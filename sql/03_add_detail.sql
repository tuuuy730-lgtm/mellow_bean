-- ==========================================================
-- 팝업용 "자세한 소개(detail)" 칸 추가
--
-- 예전 버전의 01_create_menus.sql 을 이미 실행한 경우에만 실행하세요.
-- (새 01 파일로 처음 만든 경우에는 이미 들어 있어서 필요 없어요. 실행해도 문제는 없어요.)
--
-- 사용법: 전체 복사 → SQL Editor 에 붙여넣기 → Run
-- ==========================================================


-- 1) detail 칸 추가 (이미 있으면 건너뜀)
alter table menus add column if not exists detail text;


-- 2) 기존 메뉴 6개에 소개 글 채우기 (비어 있는 메뉴만)
update menus set detail = '매일 아침 로스팅한 원두로 뽑은 에스프레소에 부드럽게 스팀한 우유를 더했어요. 고소함과 산뜻한 산미가 균형을 이루는 MELLOW BEAN의 기본 라떼입니다.'
where name = '카페 라떼' and detail is null;

update menus set detail = '카페 라떼 한 잔과 매장에서 직접 굽는 초코칩 쿠키를 함께 즐기는 세트예요. 오후의 작은 휴식으로 가장 많이 찾는 메뉴입니다.'
where name = '라떼 & 쿠키 세트' and detail is null;

update menus set detail = '그날그날 준비된 싱글 오리진 원두를 한 잔씩 핸드드립으로 내려요. 원두의 꽃향과 과일향을 온전히 느낄 수 있어요. 원두는 직원에게 물어봐 주세요.'
where name = '핸드드립 커피' and detail is null;

update menus set detail = '레몬을 직접 썰어 숙성한 수제 레몬청에 탄산수를 더했어요. 지나치게 달지 않고 상큼하게 마무리되는 여름 인기 메뉴입니다.'
where name = '레몬 에이드' and detail is null;

update menus set detail = '제철 생딸기를 듬뿍 갈아 넣고 우유와 섞어 부드럽게 만들었어요. 딸기 과육이 씹히는 시즌 한정 메뉴입니다.'
where name = '딸기 라떼' and detail is null;

update menus set detail = '에스프레소에 적신 시트 위에 마스카포네 크림을 올리고 초콜릿을 넉넉히 갈아 얹었어요. 커피와 가장 잘 어울리는 디저트입니다.'
where name = '티라미수' and detail is null;


-- 3) 결과 확인
select sort_order, name, left(detail, 30) as detail_preview
from menus
order by sort_order;
