/* ==========================================================
   MELLOW BEAN — 마이페이지
   로그인한 회원만 볼 수 있고, 자기 정보만 고칠 수 있어요.
   (진짜 보안은 sql/05_create_mypage.sql 의 규칙이 맡아요)
   ========================================================== */

let currentUser = null;

document.addEventListener('DOMContentLoaded', startMyPage);

// 로그아웃한 뒤 [뒤로 가기]로 예전 화면이 다시 보이는 것 방지
window.addEventListener('pageshow', (event) => {
  if (event.persisted) window.location.reload();
});

async function startMyPage() {
  const pageMessage = document.getElementById('pageMessage');
  if (!supabaseClient) {
    setMessage(pageMessage, '서버에 연결할 수 없습니다. 인터넷 연결을 확인하고 새로고침해 주세요.', true);
    return;
  }

  // 로그인하지 않았으면 로그인 페이지로
  const { data } = await supabaseClient.auth.getSession();
  if (!data.session) {
    window.location.replace('login.html');
    return;
  }
  currentUser = data.session.user;

  // 이 페이지에서 로그아웃하면 로그인 페이지로
  supabaseClient.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') window.location.replace('login.html');
  });

  // 프로필을 읽지 못했는데 빈칸으로 저장되면 안 되므로, 읽기에 성공해야 화면을 보여줘요
  const { data: profile, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('user_id', currentUser.id)
    .maybeSingle();

  if (error) {
    setMessage(pageMessage, toMessage(error), true);
    return;
  }

  fillForms(profile || {});
  setupForms();
  setMessage(pageMessage, '', false);
  document.getElementById('mypageContent').hidden = false;

  loadWishList();
  loadCart();
}


/* ---------- 1. 닉네임 · 이메일 · 배송정보 ---------- */

const SHIPPING_FIELDS = ['recipient', 'phone', 'postcode', 'address', 'address_detail', 'delivery_memo'];

function fillForms(profile) {
  const meta = currentUser.user_metadata || {};
  // 아직 정한 닉네임이 없으면 소셜 계정 이름을 미리 넣어 줘요
  document.getElementById('nickname').value = profile.nickname || String(meta.name || '').slice(0, 20);
  document.getElementById('email').value = currentUser.email || '';

  const shipping = document.getElementById('shippingForm').elements;
  SHIPPING_FIELDS.forEach((field) => { shipping[field].value = profile[field] || ''; });
}

function setupForms() {
  setupSaveForm('nicknameForm', async (fields) => {
    const nickname = fields.nickname.value.trim();
    if (!nickname) return { text: '닉네임을 입력해 주세요.', isError: true };
    await saveProfile({ nickname });
    return { text: '닉네임을 저장했습니다.' };
  });

  setupSaveForm('emailForm', async (fields) => {
    const email = fields.email.value.trim().toLowerCase();
    if (email === currentUser.email) return { text: '지금 쓰고 있는 이메일과 같습니다.', isError: true };

    const { data, error } = await supabaseClient.auth.updateUser({ email });
    if (error) throw error;
    currentUser = data.user;
    return data.user.email === email
      ? { text: '이메일을 변경했습니다. 다음부터 새 이메일로 로그인해 주세요.' }
      : { text: '확인 메일을 보냈습니다. 메일의 링크를 눌러야 변경이 끝납니다.' };
  });

  setupSaveForm('shippingForm', async (fields) => {
    const values = {};
    SHIPPING_FIELDS.forEach((field) => { values[field] = fields[field].value.trim() || null; });
    await saveProfile(values);
    return { text: '배송정보를 저장했습니다.' };
  });
}

// 넘겨준 항목만 저장하고 나머지는 그대로 둬요
async function saveProfile(values) {
  const { error } = await supabaseClient.from('profiles').upsert({ user_id: currentUser.id, ...values });
  if (error) throw error;
}

function setupSaveForm(formId, save) {
  const form = document.getElementById(formId);
  const message = form.querySelector('.form-message');
  const button = form.querySelector('button');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    setMessage(message, '저장하고 있어요…', false);
    try {
      const result = await save(form.elements);
      setMessage(message, result.text, Boolean(result.isError));
    } catch (error) {
      console.error('[MELLOW BEAN] 저장 오류:', error);
      setMessage(message, toMessage(error), true);
    } finally {
      button.disabled = false;
    }
  });
}


/* ---------- 2. 찜한 내역 ---------- */

async function loadWishList() {
  const list = document.getElementById('wishList');
  const message = document.getElementById('wishMessage');
  const { data, error } = await supabaseClient
    .from('wishlists')
    .select('menu_id, menus(name, price, image_url, image_alt)')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    unlock(list);
    setMessage(message, toMessage(error), true);
    return;
  }

  list.replaceChildren(...data.map((row) => createItem(row, [
    createActionButton('삭제', `${menuName(row)} 찜 삭제`, () => changeList(list, message, loadWishList, () =>
      supabaseClient.from('wishlists').delete().match({ user_id: currentUser.id, menu_id: row.menu_id })
    )),
  ])));
  setMessage(message, data.length ? '' : '찜한 메뉴가 없습니다. 메뉴를 눌러 찜해 보세요.', false);
}


/* ---------- 3. 장바구니 ---------- */

async function loadCart() {
  const list = document.getElementById('cartList');
  const message = document.getElementById('cartMessage');
  const total = document.getElementById('cartTotal');
  const { data, error } = await supabaseClient
    .from('cart_items')
    .select('menu_id, quantity, menus(name, price, image_url, image_alt)')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    unlock(list);
    setMessage(message, toMessage(error), true);
    return;
  }

  list.replaceChildren(...data.map((row) => {
    const key = { user_id: currentUser.id, menu_id: row.menu_id };
    const setQuantity = (quantity) => changeList(list, message, loadCart, () =>
      supabaseClient.from('cart_items').update({ quantity }).match(key));

    const minus = createActionButton('−', `${menuName(row)} 수량 줄이기`, () => setQuantity(row.quantity - 1));
    minus.disabled = row.quantity <= 1;
    const quantity = document.createElement('span');
    quantity.className = 'quantity';
    quantity.textContent = row.quantity;
    const plus = createActionButton('+', `${menuName(row)} 수량 늘리기`, () => setQuantity(row.quantity + 1));
    plus.disabled = row.quantity >= 99;
    const remove = createActionButton('삭제', `${menuName(row)} 장바구니에서 삭제`, () =>
      changeList(list, message, loadCart, () => supabaseClient.from('cart_items').delete().match(key)));

    return createItem(row, [minus, quantity, plus, remove]);
  }));

  // 판매가 중지된 메뉴는 합계에서 빼요
  const sum = data.reduce((acc, row) => acc + (row.menus ? row.menus.price * row.quantity : 0), 0);
  total.textContent = `합계 ${sum.toLocaleString('ko-KR')}원`;
  total.hidden = data.length === 0;
  setMessage(message, data.length ? '' : '장바구니가 비어 있습니다. 메뉴를 눌러 담아 보세요.', false);
}


/* ---------- 도우미 ---------- */

// 목록 바꾸기 공통 처리: 버튼 잠금 → 서버에 저장 → 목록 다시 불러오기
async function changeList(list, message, reload, request) {
  const buttons = [...list.querySelectorAll('button')];
  const wasDisabled = buttons.map((button) => button.disabled);
  buttons.forEach((button) => { button.disabled = true; });

  const { error } = await request();
  if (error) {
    console.error('[MELLOW BEAN] 목록 변경 오류:', error);
    buttons.forEach((button, i) => { button.disabled = wasDisabled[i]; });
    setMessage(message, toMessage(error), true);
    return;
  }
  await reload();
}

function unlock(list) {
  list.querySelectorAll('button').forEach((button) => { button.disabled = false; });
}

// 사이트에서 숨긴 메뉴는 정보를 읽을 수 없어요
function menuName(row) {
  return row.menus ? row.menus.name : '지금은 판매하지 않는 메뉴';
}

function createItem(row, actions) {
  const item = document.createElement('li');
  item.className = 'my-item';

  const hasPhoto = row.menus && row.menus.image_url;
  const photo = document.createElement(hasPhoto ? 'img' : 'span');
  photo.className = 'my-item-photo';
  if (hasPhoto) {
    photo.src = row.menus.image_url;
    photo.alt = row.menus.image_alt || row.menus.name;
  }

  const text = document.createElement('div');
  const name = document.createElement('span');
  name.className = 'my-item-name';
  name.textContent = menuName(row);
  text.append(name);
  if (row.menus) {
    const price = document.createElement('span');
    price.className = 'my-item-price';
    price.textContent = `${row.menus.price.toLocaleString('ko-KR')}원`;
    text.append(price);
  }

  const actionBox = document.createElement('div');
  actionBox.className = 'my-item-actions';
  actionBox.append(...actions);

  item.append(photo, text, actionBox);
  return item;
}

function createActionButton(label, ariaLabel, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action-button';
  button.textContent = label;
  button.setAttribute('aria-label', ariaLabel);
  button.addEventListener('click', onClick);
  return button;
}

function setMessage(element, text, isError) {
  element.textContent = text;
  element.classList.toggle('is-error', isError);
}

function toMessage(error) {
  const messages = {
    PGRST205: '마이페이지 테이블이 아직 없습니다. sql/05_create_mypage.sql 을 실행해 주세요.',
    '42P01': '마이페이지 테이블이 아직 없습니다. sql/05_create_mypage.sql 을 실행해 주세요.',
    email_exists: '이미 다른 회원이 쓰고 있는 이메일입니다.',
    email_address_invalid: '사용할 수 없는 이메일 주소입니다.',
    email_address_not_authorized: '지금은 이 이메일 주소로 확인 메일을 보낼 수 없습니다.',
    over_email_send_rate_limit: '메일을 너무 많이 보냈습니다. 잠시 후 다시 시도해 주세요.',
  };
  return messages[error.code] || '문제가 발생했습니다. 잠시 후 다시 시도해 주세요.';
}
