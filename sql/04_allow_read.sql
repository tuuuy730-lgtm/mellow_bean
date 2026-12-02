-- ==========================================================
-- 사이트가 메뉴를 읽을 수 있게 허용하기
--
-- 언제 쓰나요?
--   "permission denied for table menus" 오류가 날 때 한 번만 실행
--   (지금의 01_create_menus.sql 에는 이 내용이 이미 들어 있어요)
--
-- 읽기만 허용해요. 추가·수정·삭제 권한은 주지 않아요.
-- ==========================================================

grant select on public.menus to anon, authenticated;


-- 결과 확인: anon / SELECT 와 authenticated / SELECT 가 보이면 성공
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'menus'
  and grantee in ('anon', 'authenticated')
order by grantee, privilege_type;
