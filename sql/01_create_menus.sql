-- ==========================================================
-- MELLOW BEAN 메뉴 테이블 만들기 (처음 한 번만 실행)
--
-- 사용법
--   1. Supabase 프로젝트 → 왼쪽 메뉴 [SQL Editor] → [New query]
--   2. 이 파일 내용을 전부 복사해서 붙여넣기
--   3. [Run] 버튼 (또는 Ctrl + Enter)
--   4. 아래 결과 창에 메뉴 6줄이 보이면 성공
--
-- 여러 번 실행해도 안전해요. (테이블·메뉴가 중복으로 생기지 않아요)
-- 이미 예전 버전을 실행했다면 03_add_detail.sql 만 실행하면 돼요.
-- ==========================================================


-- 1) 메뉴 테이블
--    메뉴 카드: 사진 / 이름 / 설명 / 가격
--    팝업창:    큰 사진 / 이름 / 가격 / 설명 / 자세한 소개(detail)
create table if not exists menus (
  id            bigint generated always as identity primary key,  -- 메뉴 번호 (자동)
  name          text    not null,              -- 메뉴 이름          예) 카페 라떼
  description   text,                          -- 한 줄 설명 (카드)  예) 고소한 우유와 에스프레소의 균형
  detail        text,                          -- 자세한 소개 (팝업에만 보임, 비워도 됨)
  price         integer not null,              -- 가격 (숫자만)      예) 5500  → 화면에는 "5,500원"
  image_url     text,                          -- 사진 경로          예) images/cafe-latte.jpg
  image_alt     text,                          -- 사진 설명 (화면에 안 보이지만 시각장애인용 읽기·검색에 쓰여요)
  sort_order    integer not null default 0,    -- 보여줄 순서 (작을수록 앞)
  is_available  boolean not null default true, -- true = 판매 중, false = 사이트에서 숨김
  created_at    timestamptz not null default now()  -- 등록 시각 (자동)
);


-- 2) 보안 설정
--    손님(사이트 방문자)은 "판매 중인 메뉴를 읽기"만 할 수 있어요.
--    메뉴 추가·수정·삭제는 Supabase 화면(SQL Editor, Table Editor)에서만 가능해요.
alter table menus enable row level security;

-- 사이트가 메뉴를 읽을 수 있게 허용 (읽기만! 추가·수정·삭제 권한은 주지 않아요)
grant select on public.menus to anon, authenticated;

drop policy if exists "누구나 판매 중인 메뉴 보기" on menus;
create policy "누구나 판매 중인 메뉴 보기"
  on menus
  for select
  to anon, authenticated
  using (is_available = true);


-- 3) 지금 사이트에 있는 메뉴 6개 넣기 (테이블이 비어 있을 때만)
insert into menus (name, description, detail, price, image_url, image_alt, sort_order)
select * from (values
  ('카페 라떼', '고소한 우유와 에스프레소의 균형',
   '매일 아침 로스팅한 원두로 뽑은 에스프레소에 부드럽게 스팀한 우유를 더했어요. 고소함과 산뜻한 산미가 균형을 이루는 MELLOW BEAN의 기본 라떼입니다.',
   5500, 'images/cafe-latte.jpg', '유리잔에 담긴 카페 라떼', 1),
  ('라떼 & 쿠키 세트', '따뜻한 라떼와 수제 초코칩 쿠키',
   '카페 라떼 한 잔과 매장에서 직접 굽는 초코칩 쿠키를 함께 즐기는 세트예요. 오후의 작은 휴식으로 가장 많이 찾는 메뉴입니다.',
   7500, 'images/latte-with-cookie.jpg', '라떼아트를 올린 라떼와 초코칩 쿠키', 2),
  ('핸드드립 커피', '한 잔씩 천천히 내리는 싱글 오리진',
   '그날그날 준비된 싱글 오리진 원두를 한 잔씩 핸드드립으로 내려요. 원두의 꽃향과 과일향을 온전히 느낄 수 있어요. 원두는 직원에게 물어봐 주세요.',
   6500, 'images/hand-drip-coffee.jpg', '핸드드립으로 내리는 커피', 3),
  ('레몬 에이드', '직접 담근 레몬청으로 만든 상큼한 에이드',
   '레몬을 직접 썰어 숙성한 수제 레몬청에 탄산수를 더했어요. 지나치게 달지 않고 상큼하게 마무리되는 여름 인기 메뉴입니다.',
   6000, 'images/lemon-ade.jpg', '줄무늬 빨대를 꽂은 레몬 에이드', 4),
  ('딸기 라떼', '생딸기를 갈아 넣은 부드러운 라떼',
   '제철 생딸기를 듬뿍 갈아 넣고 우유와 섞어 부드럽게 만들었어요. 딸기 과육이 씹히는 시즌 한정 메뉴입니다.',
   6500, 'images/strawberry-latte.jpg', '딸기를 올린 딸기 라떼', 5),
  ('티라미수', '마스카포네 크림과 진한 초콜릿',
   '에스프레소에 적신 시트 위에 마스카포네 크림을 올리고 초콜릿을 넉넉히 갈아 얹었어요. 커피와 가장 잘 어울리는 디저트입니다.',
   7000, 'images/tiramisu.jpg', '초콜릿을 올린 티라미수', 6)
) as v(name, description, detail, price, image_url, image_alt, sort_order)
where not exists (select 1 from menus);


-- 4) 결과 확인
select id, sort_order, name, price, is_available
from menus
order by sort_order;
