/* ==========================================================
   MELLOW BEAN — 상단 로그인 버튼 (index.html, mypage.html)
   로그인 전: [회원가입] [로그인]  /  로그인 후: [마이페이지] [로그아웃]
   회원가입·로그인 기능은 login.html + js/login.js
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {
  if (!supabaseClient) return;   // 연결이 안 되면 로그인 전 모습 그대로

  // 페이지를 열 때, 로그인·로그아웃할 때마다 실행돼요
  supabaseClient.auth.onAuthStateChange((event, session) => {
    showAuthButtons(Boolean(session));
  });

  const logoutButton = document.getElementById('logoutButton');
  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    // local: 지금 이 브라우저에서만 로그아웃
    const { error } = await supabaseClient.auth.signOut({ scope: 'local' });
    logoutButton.disabled = false;

    if (error) {
      console.error('[MELLOW BEAN] 로그아웃 오류:', error);
      alert('로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  });
});

function showAuthButtons(isLoggedIn) {
  document.querySelectorAll('[data-auth]').forEach((el) => {
    el.hidden = (el.dataset.auth === 'in') !== isLoggedIn;
  });
}
