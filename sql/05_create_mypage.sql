-- ==========================================================
-- MELLOW BEAN 마이페이지용 테이블 만들기 (한 번만 실행)
--
-- 사용법: 전체 복사 → Supabase [SQL Editor]에 붙여넣기 → [Run]
-- 먼저 01_create_menus.sql 로 menus 테이블이 만들어져 있어야 해요.
-- 여러 번 실행해도 저장된 내용은 지워지지 않아요.
--
--   profiles   : 닉네임, 배송정보 (이메일은 Supabase Auth가 따로 보관)
--   wishlists  : 찜한 메뉴
--   cart_items : 장바구니 메뉴와 수량
-- ==========================================================


-- 1) 테이블 (회원이 탈퇴하면 그 회원의 내용도 함께 지워져요)
create table if not exists public.profiles (
  user_id         uuid primary key references auth.users (id) on delete cascade,
  nickname        text check (char_length(nickname) <= 20),
  recipient       text check (char_length(recipient) <= 30),        -- 받는 사람
  phone           text check (char_length(phone) <= 20),            -- 연락처
  postcode        text check (char_length(postcode) <= 10),         -- 우편번호
  address         text check (char_length(address) <= 200),         -- 주소
  address_detail  text check (char_length(address_detail) <= 100),  -- 상세 주소
  delivery_memo   text check (char_length(delivery_memo) <= 100)    -- 배송 요청사항
);

create table if not exists public.wishlists (
  user_id     uuid   not null references auth.users (id) on delete cascade,
  menu_id     bigint not null references public.menus (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, menu_id)
);

create table if not exists public.cart_items (
  user_id     uuid    not null references auth.users (id) on delete cascade,
  menu_id     bigint  not null references public.menus (id) on delete cascade,
  quantity    integer not null default 1 check (quantity between 1 and 99),
  created_at  timestamptz not null default now(),
  primary key (user_id, menu_id)
);


-- 2) 보안 설정: 로그인한 회원이 "자기 것만" 보고 고칠 수 있어요
alter table public.profiles   enable row level security;
alter table public.wishlists  enable row level security;
alter table public.cart_items enable row level security;

drop policy if exists "본인 프로필만" on public.profiles;
create policy "본인 프로필만" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "본인 찜만" on public.wishlists;
create policy "본인 찜만" on public.wishlists
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "본인 장바구니만" on public.cart_items;
create policy "본인 장바구니만" on public.cart_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);


-- 3) 권한: 로그인하지 않은 방문자(anon)는 아예 접근 불가
revoke all on public.profiles, public.wishlists, public.cart_items from anon, authenticated;
grant select, insert, update, delete
  on public.profiles, public.wishlists, public.cart_items to authenticated;

notify pgrst, 'reload schema';   -- 새 테이블을 사이트에서 바로 쓸 수 있게 알리기


-- 4) 결과 확인: 3줄이 나오고 rowsecurity가 모두 true면 성공
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'wishlists', 'cart_items')
order by tablename;
