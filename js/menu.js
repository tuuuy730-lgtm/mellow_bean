/* ==========================================================
   MELLOW BEAN — 메뉴 (Supabase 연결)
   1. Supabase의 menus 테이블에서 판매 중인 메뉴를 불러와요
   2. 한 페이지에 12개씩 카드로 그려요 (넘치면 페이지 버튼 생성)
   3. 카드를 누르면 상세 팝업을 열어요

   메뉴 추가·수정은 코드가 아니라 SQL로 해요 → sql/02_manage_menus.sql
   ========================================================== */

const MENUS_PER_PAGE = 12;   // 한 페이지에 보여줄 메뉴 수

const menuState = {
  items: [],   // Supabase에서 불러온 전체 메뉴
  page: 1,     // 지금 보고 있는 페이지
};

document.addEventListener('DOMContentLoaded', () => {
  setupMenuModal();
  loadMenus();
});


/* ---------- 1. 메뉴 불러오기 ---------- */

async function loadMenus() {
  if (!isSupabaseReady()) {
    showMenuStatus('메뉴를 불러올 수 없어요. (js/supabase-config.js 에 Supabase 연결 정보를 넣어주세요)');
    console.warn('[MELLOW BEAN] supabase-config.js 의 SUPABASE_URL / SUPABASE_KEY 를 확인하세요.');
    return;
  }

  try {
    const { data, error } = await supabaseClient   // js/supabase-client.js 에서 만든 연결
      .from('menus')
      .select('*')
      .eq('is_available', true)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (error) throw error;

    menuState.items = data || [];

    if (menuState.items.length === 0) {
      showMenuStatus('지금은 준비 중인 메뉴예요. 곧 만나요!');
      return;
    }

    hideMenuStatus();
    renderMenuPage(1, false);
  } catch (err) {
    console.error('[MELLOW BEAN] 메뉴 불러오기 실패:', err);
    showMenuStatus('메뉴를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}

// 연결 정보가 제대로 들어 있는지 확인
function isSupabaseReady() {
  return (
    window.supabase &&
    typeof SUPABASE_URL === 'string' &&
    typeof SUPABASE_KEY === 'string' &&
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_KEY.length > 20
  );
}

function showMenuStatus(message) {
  const status = document.getElementById('menuStatus');
  status.textContent = message;
  status.hidden = false;
}

function hideMenuStatus() {
  document.getElementById('menuStatus').hidden = true;
}


/* ---------- 2. 카드 그리기 + 페이지 나누기 ---------- */

function renderMenuPage(page, scrollToTop) {
  const totalPages = Math.ceil(menuState.items.length / MENUS_PER_PAGE);
  menuState.page = Math.min(Math.max(page, 1), totalPages);

  // 이번 페이지에 보여줄 메뉴만 잘라내기 (1페이지: 0~11번, 2페이지: 12~23번 …)
  const start = (menuState.page - 1) * MENUS_PER_PAGE;
  const pageItems = menuState.items.slice(start, start + MENUS_PER_PAGE);

  const grid = document.getElementById('menuGrid');
  const cards = pageItems.map(createMenuCard);
  grid.replaceChildren(...cards);

  renderPagination(totalPages);

  if (scrollToTop) {
    // 페이지를 바꿨을 때는 카드를 바로 보여주고, 메뉴 섹션 맨 위로 이동
    cards.forEach((card) => card.classList.add('is-visible'));
    document.getElementById('menu').scrollIntoView();
  } else {
    revealOnScroll(cards);
  }
}

// 메뉴 하나 → 카드 하나 (디자인은 css/style.css 의 .menu-card)
function createMenuCard(menu) {
  const item = document.createElement('li');
  item.className = 'menu-item reveal';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'menu-card';
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openMenuModal(menu));

  const photo = document.createElement('span');
  photo.className = 'menu-photo';
  if (menu.image_url) {
    const img = document.createElement('img');
    img.src = menu.image_url;
    img.alt = menu.image_alt || menu.name;
    img.loading = 'lazy';
    photo.append(img);
  }

  button.append(
    photo,
    createText('span', 'menu-name', menu.name),
    createText('span', 'menu-desc', menu.description),
    createText('span', 'menu-price', formatPrice(menu.price))
  );

  item.append(button);
  return item;
}

// 페이지 버튼:  ‹  1  2  3  ›
function renderPagination(totalPages) {
  const nav = document.getElementById('menuPagination');

  if (totalPages <= 1) {
    nav.hidden = true;
    nav.replaceChildren();
    return;
  }

  const current = menuState.page;
  const buttons = [];

  buttons.push(createPageButton('‹', current - 1, '이전 페이지', current === 1));

  for (let p = 1; p <= totalPages; p++) {
    const btn = createPageButton(String(p), p, `${p}페이지`, false);
    if (p === current) btn.setAttribute('aria-current', 'page');
    buttons.push(btn);
  }

  buttons.push(createPageButton('›', current + 1, '다음 페이지', current === totalPages));

  nav.replaceChildren(...buttons);
  nav.hidden = false;
}

function createPageButton(label, targetPage, ariaLabel, disabled) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pagination-button';
  btn.textContent = label;
  btn.setAttribute('aria-label', ariaLabel);
  btn.disabled = disabled;
  btn.addEventListener('click', () => renderMenuPage(targetPage, true));
  return btn;
}


/* ---------- 3. 상세 팝업 ---------- */

function setupMenuModal() {
  const modal = document.getElementById('menuModal');

  document.getElementById('menuModalClose').addEventListener('click', () => modal.close());

  // 팝업 바깥(어두운 배경)을 누르면 닫기
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.close();
  });

  // 닫히면 뒤 페이지 스크롤 다시 허용 (Esc 키로 닫아도 동작)
  modal.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open');
  });
}

function openMenuModal(menu) {
  const modal = document.getElementById('menuModal');
  const image = document.getElementById('menuModalImage');
  const detail = document.getElementById('menuModalDetail');

  image.src = menu.image_url || '';
  image.alt = menu.image_alt || menu.name;
  image.hidden = !menu.image_url;

  document.getElementById('menuModalName').textContent = menu.name;
  document.getElementById('menuModalPrice').textContent = formatPrice(menu.price);
  document.getElementById('menuModalDesc').textContent = menu.description || '';

  detail.textContent = menu.detail || '';
  detail.hidden = !menu.detail;

  document.documentElement.classList.add('modal-open');  // 뒤 페이지 스크롤 막기
  prepareMenuActions(menu);   // 찜하기·장바구니 버튼 준비 (js/shop.js)
  modal.showModal();
}


/* ---------- 도우미 ---------- */

// 5500 → "5,500원"
function formatPrice(price) {
  return `${Number(price).toLocaleString('ko-KR')}원`;
}

// 글자는 textContent로만 넣어요 (DB에 이상한 태그가 들어가도 안전)
function createText(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text || '';
  return el;
}
