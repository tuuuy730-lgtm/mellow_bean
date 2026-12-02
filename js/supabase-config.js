/* ==========================================================
   Supabase 연결 정보
   Supabase → 상단 [Connect] 버튼 또는 [Project Settings] → [API Keys] 에서 복사

   ※ 여기에는 "공개용 키"만 넣으세요.
     - 넣어도 되는 키:  anon public  또는  sb_publishable_ 로 시작하는 키
     - 절대 넣으면 안 되는 키:  service_role  또는  sb_secret_ 로 시작하는 키
   공개용 키는 사이트에 노출돼도 괜찮아요. 01_create_menus.sql 의 보안 설정 때문에
   방문자는 "판매 중인 메뉴 읽기"만 할 수 있어요.
   ========================================================== */

const SUPABASE_URL = '여기에_Project_URL_붙여넣기';       // 예) https://abcdefgh.supabase.co
const SUPABASE_KEY = '여기에_공개용_키_붙여넣기';          // 예) sb_publishable_... 또는 eyJhbGciOi...
