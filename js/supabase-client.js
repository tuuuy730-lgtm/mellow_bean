/* ==========================================================
   MELLOW BEAN — Supabase 연결
   주소와 키는 js/supabase-config.js 한 곳에서만 관리해요.
   (Publishable Key만 사용. Secret Key는 절대 넣지 않아요)

   불러오는 순서: supabase-js(CDN) → supabase-config.js → 이 파일
   ========================================================== */

// 연결에 실패하면 null (라이브러리나 설정 파일을 못 불러온 경우)
const supabaseClient =
  window.supabase && typeof SUPABASE_URL === 'string' && typeof SUPABASE_KEY === 'string'
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;
