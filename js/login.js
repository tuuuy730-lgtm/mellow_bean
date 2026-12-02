/* ==========================================================
   MELLOW BEAN — 로그인 · 회원가입 (Supabase Auth)
   1. 회원가입: 입력 확인 → 가입 → index.html로 이동 (인증이 켜져 있으면 메일 안내)
   2. 로그인:   입력 확인 → 로그인 → index.html로 이동
   3. 소셜 로그인: 카카오 · 구글 · 애플 (Supabase에서 켜야 작동)
   ========================================================== */

// 인증 메일의 링크를 눌러 돌아왔을 때 주소 뒤에 붙는 정보
const returnInfo = new URLSearchParams(window.location.hash.slice(1));

document.addEventListener('DOMContentLoaded', () => {
  setupForm('signupForm', 'signupMessage', signUp);
  setupForm('loginForm', 'loginMessage', logIn);
  setupSocialButtons();
  setupSwitchButtons();
  showReturnMessage();
});


/* ---------- 화면 전환: 로그인 ↔ 회원가입 ---------- */

function setupSwitchButtons() {
  document.querySelectorAll('[data-show]').forEach((button) => {
    button.addEventListener('click', () => {
      showForm(button.dataset.show);
      document.querySelector(`#${button.dataset.show} input`).focus();
    });
  });

  // 메인 화면의 [회원가입]으로 들어오면(login.html#signupForm) 회원가입 칸을 바로 보여주기
  if (window.location.hash === '#signupForm') showForm('signupForm');
}

function showForm(formId) {
  ['loginForm', 'signupForm'].forEach((id) => {
    document.getElementById(id).hidden = id !== formId;
  });
  // 이전 화면의 메시지는 지우기
  showMessage(document.getElementById('loginMessage'), '', false);
  showMessage(document.getElementById('signupMessage'), '', false);
}


/* ---------- 1. 회원가입 ---------- */

async function signUp(email, password, message) {
  if (!isStrongPassword(password)) {
    showMessage(message, '비밀번호는 영문, 숫자, 특수기호를 모두 포함해 6자 이상이어야 합니다.', true);
    return;
  }

  // 인증 메일의 링크를 누르면 이 페이지로 돌아오기 (파일로 직접 열었을 때는 제외)
  const options = window.location.protocol.startsWith('http')
    ? { emailRedirectTo: window.location.origin + window.location.pathname }
    : {};

  const { data, error } = await supabaseClient.auth.signUp({ email, password, options });
  if (error) throw error;

  // 이미 가입된 이메일이면 Supabase는 오류 대신 identities가 빈 결과를 줘요
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    showMessage(message, '이미 가입된 이메일입니다. 로그인해 주세요.', true);
    return;
  }

  document.getElementById('signupForm').reset();

  // 이메일 인증이 꺼져 있으면 가입과 동시에 로그인돼요
  if (data.session) {
    showMessage(message, '회원가입이 완료되었습니다. 잠시 후 이동합니다.', false);
    goToMain();
  } else {
    showMessage(message, '인증 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요.', false);
  }
}

// 영문 + 숫자 + 특수기호 모두 포함, 6자 이상
function isStrongPassword(password) {
  return (
    password.length >= 6 &&
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[!-\/:-@\[-`{-~]/.test(password)
  );
}


/* ---------- 2. 로그인 ---------- */

async function logIn(email, password, message) {
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) throw error;

  showMessage(message, '로그인되었습니다. 잠시 후 이동합니다.', false);
  goToMain();
}

// 메시지를 읽을 시간을 잠깐 준 뒤 메인 화면으로 이동
function goToMain() {
  setTimeout(() => { window.location.href = 'index.html'; }, 800);
}


/* ---------- 3. 소셜 로그인 (카카오 · 구글 · 애플) ---------- */

const SOCIAL_NAMES = { kakao: '카카오', google: '구글', apple: '애플' };

function setupSocialButtons() {
  document.querySelectorAll('[data-provider]').forEach((button) => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await socialLogIn(button.dataset.provider);
      } catch (error) {
        console.error('[MELLOW BEAN] 소셜 로그인 오류:', error);
        showMessage(document.getElementById('loginMessage'), '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', true);
      } finally {
        button.disabled = false;
      }
    });
  });
}

async function socialLogIn(provider) {
  const message = document.getElementById('loginMessage');
  const name = SOCIAL_NAMES[provider];

  if (!supabaseClient) {
    showMessage(message, '서버에 연결할 수 없습니다. 인터넷 연결을 확인하고 새로고침해 주세요.', true);
    return;
  }

  // Supabase에서 켜 둔 로그인인지 먼저 확인 (꺼져 있으면 영어 오류 화면으로 넘어가 버려요)
  showMessage(message, `${name} 로그인을 준비하고 있습니다…`, false);
  const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
  if (!response.ok) throw new Error(`settings ${response.status}`);
  const settings = await response.json();

  if (!settings.external[provider]) {
    showMessage(message, `${name} 로그인은 아직 준비 중입니다.`, true);
    return;
  }

  // 로그인 후 돌아오려면 http 주소가 필요해요 (파일을 직접 연 file:// 주소로는 돌아올 수 없어요)
  if (!window.location.protocol.startsWith('http')) {
    showMessage(message, '소셜 로그인은 웹 주소(http)로 열었을 때만 사용할 수 있습니다.', true);
    return;
  }

  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider,
    options: { redirectTo: new URL('index.html', window.location.href).href },
  });
  if (error) throw error;
}


/* ---------- 도우미 ---------- */

// 두 폼의 공통 처리: 빈칸 확인, 버튼 잠금, 오류 메시지
function setupForm(formId, messageId, action) {
  const form = document.getElementById(formId);
  const message = document.getElementById(messageId);
  const button = form.querySelector('button');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const emailInput = form.elements.email;
    const email = emailInput.value.trim();
    const password = form.elements.password.value;

    if (!email || !emailInput.validity.valid) {
      showMessage(message, '이메일 주소를 정확히 입력해 주세요.', true);
      return;
    }
    if (!password) {
      showMessage(message, '비밀번호를 입력해 주세요.', true);
      return;
    }
    if (!supabaseClient) {
      showMessage(message, '서버에 연결할 수 없습니다. 인터넷 연결을 확인하고 새로고침해 주세요.', true);
      return;
    }

    button.disabled = true;   // 두 번 눌리는 것 방지
    showMessage(message, '처리 중입니다…', false);
    try {
      await action(email, password, message);
    } catch (error) {
      console.error('[MELLOW BEAN] 로그인/회원가입 오류:', error);
      showMessage(message, toKoreanError(error), true);
    } finally {
      button.disabled = false;
    }
  });
}

function showMessage(element, text, isError) {
  element.textContent = text;
  element.classList.toggle('is-error', isError);
}

// 인증 메일 링크를 누르고 돌아온 경우의 안내
function showReturnMessage() {
  const message = document.getElementById('loginMessage');
  if (returnInfo.has('error')) {
    showMessage(message, '인증 링크가 만료되었거나 이미 사용되었습니다. 로그인해 보고, 안 되면 다시 가입해 주세요.', true);
  } else if (returnInfo.get('type') === 'signup') {
    showMessage(message, '이메일 인증이 완료되었습니다. 로그인해 주세요.', false);
  }
}

// Supabase 오류 코드 → 한국어 메시지
function toKoreanError(error) {
  const messages = {
    // 보안을 위해 Supabase는 이메일과 비밀번호 중 무엇이 틀렸는지 알려주지 않아요
    invalid_credentials: '이메일 또는 비밀번호가 틀렸습니다.',
    email_not_confirmed: '이메일 인증이 아직 끝나지 않았습니다. 메일함의 인증 링크를 눌러 주세요.',
    user_already_exists: '이미 가입된 이메일입니다. 로그인해 주세요.',
    email_exists: '이미 가입된 이메일입니다. 로그인해 주세요.',
    weak_password: '비밀번호가 너무 약합니다. 영문, 숫자, 특수기호를 섞어 더 길게 만들어 주세요.',
    email_address_invalid: '사용할 수 없는 이메일 주소입니다.',
    email_address_not_authorized: '지금은 이 이메일 주소로 인증 메일을 보낼 수 없습니다. (Supabase 메일 설정 필요)',
    over_email_send_rate_limit: '인증 메일을 너무 많이 보냈습니다. 잠시 후 다시 시도해 주세요.',
    over_request_rate_limit: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    signup_disabled: '지금은 회원가입을 받지 않습니다.',
  };

  if (messages[error.code]) return messages[error.code];
  if (error.name === 'AuthRetryableFetchError') return '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';
  return '문제가 발생했습니다. 잠시 후 다시 시도해 주세요.';
}
