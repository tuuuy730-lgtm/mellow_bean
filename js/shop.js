/* ==========================================================
   MELLOW BEAN — 메뉴 팝업의 [찜하기] [장바구니 담기]
   로그인한 회원만 쓸 수 있고, 담은 내용은 mypage.html 에서 봐요.
   js/menu.js 가 팝업을 열 때 prepareMenuActions(menu)를 불러요.
   ========================================================== */

let selectedMenu = null;

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('wishButton').addEventListener('click', () => runMenuAction(toggleWish));
  document.getElementById('cartButton').addEventListener('click', () => runMenuAction(addToCart));
});

// 팝업이 열릴 때: 이미 찜한 메뉴인지 확인
async function prepareMenuActions(menu) {
  selectedMenu = menu;
  showWished(false);
  showShopMessage('');

  const user = await getUser();
  if (!user) return;
  const { data } = await supabaseClient
    .from('wishlists').select('menu_id').match({ user_id: user.id, menu_id: menu.id }).maybeSingle();

  // 확인하는 사이 다른 메뉴를 열었다면 무시
  if (selectedMenu === menu && data) showWished(true);
}

async function runMenuAction(action) {
  const buttons = [document.getElementById('wishButton'), document.getElementById('cartButton')];
  const menu = selectedMenu;
  buttons.forEach((button) => { button.disabled = true; });
  try {
    const user = await getUser();
    if (!user) {
      showShopMessage('로그인한 회원만 이용할 수 있습니다.', 'login.html', '로그인하기');
      return;
    }
    await action(user, menu);
  } catch (error) {
    console.error('[MELLOW BEAN] 찜/장바구니 오류:', error);
    showShopMessage('저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
  }
}

async function toggleWish(user, menu) {
  const key = { user_id: user.id, menu_id: menu.id };
  const wished = document.getElementById('wishButton').getAttribute('aria-pressed') === 'true';

  const { error } = wished
    ? await supabaseClient.from('wishlists').delete().match(key)
    : await supabaseClient.from('wishlists').upsert(key);
  if (error) throw error;

  if (selectedMenu !== menu) return;
  showWished(!wished);
  if (wished) showShopMessage('찜을 취소했습니다.');
  else showShopMessage('찜했습니다.', 'mypage.html', '마이페이지 보기');
}

// 이미 담은 메뉴면 수량을 1 늘려요 (최대 99개)
async function addToCart(user, menu) {
  const key = { user_id: user.id, menu_id: menu.id };
  const found = await supabaseClient.from('cart_items').select('quantity').match(key).maybeSingle();
  if (found.error) throw found.error;

  const quantity = Math.min((found.data ? found.data.quantity : 0) + 1, 99);
  const { error } = await supabaseClient.from('cart_items').upsert({ ...key, quantity });
  if (error) throw error;

  if (selectedMenu !== menu) return;
  showShopMessage(`장바구니에 담았습니다. (${quantity}개)`, 'mypage.html', '마이페이지 보기');
}

async function getUser() {
  if (!supabaseClient) return null;
  const { data } = await supabaseClient.auth.getSession();
  return data.session ? data.session.user : null;
}

function showWished(wished) {
  const button = document.getElementById('wishButton');
  button.setAttribute('aria-pressed', String(wished));
  button.textContent = wished ? '♥ 찜한 메뉴' : '♡ 찜하기';
}

function showShopMessage(text, href, linkText) {
  const message = document.getElementById('shopMessage');
  message.textContent = text;
  if (href) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = linkText;
    message.append(' ', link);
  }
}
