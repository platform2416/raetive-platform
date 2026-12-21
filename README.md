# 래티브플랫폼 대표 홈페이지

배달대행 프로그램 개발·공급 본사 **래티브플랫폼**의 단일 대표 홈페이지입니다.
GitHub Pages: https://platform2416.github.io/raetive-platform/

## 구성

- `index.html` — 단일 페이지 (히어로 · 파트너 띠 · 핵심 솔루션 · 신뢰할 수 있는 플랫폼 기준 · 전국 네트워크 · 프로그램 다운로드 · 문의 · 푸터, 상단 `구매` 메뉴 → 구매·결제 모달). 첫 화면 히어로(`#hero`) 배경은 21초 스토리 영상(`assets/video/hero-story.mp4`, 무한 반복·자동재생·음소거)으로, 초기 로딩 순간에는 포스터(`assets/img/hero-ak550-poster.png`)가 먼저 보이며 우측 하단(모바일은 헤더 아래 우측 상단) `🔇/🔊` 버튼으로 소리를 켜고 끌 수 있습니다. PC 히어로 높이는 `clamp(540px, 76vh, 720px)`로 제한하고, 영상 프레임은 16:9 비율(최대 1480px)로 가운데 정렬해 초광폭에서도 바이크가 과도하게 확대·잘리지 않습니다. 히어로 바로 아래 `#partners`는 `partners_json` 이름들이 끊김 없이 왼쪽으로 흐르는 한 줄 마퀴 띠(목록이 없으면 숨김, `prefers-reduced-motion`이면 정지)이고, `#news` 아래 `#network`는 숫자 배지·지역별 분포 바·운영 거점 칩·문의 CTA 카드 섹션(목록이 모두 비면 제목만 표시)입니다.
- `assets/css/style.css` — 다크 네이비/블랙 + 시안·골드 테마, 모바일 반응형
- `assets/js/config.js` — 상담 연락처·Supabase 공개 키 설정
- `assets/js/app.js` — 안내 모달(이용약관·개인정보처리방침·환불 규정), 공지 팝업(오늘 하루 안 열기, Asia/Seoul 날짜 기준), 문의 폼(제출 즉시 접수·Supabase 저장, 메일 알림), 카카오톡 상담 버튼(문의 카드·주문 확인 모달), 구매·결제 모달(품목별 수량 조절·소계·총액 합산 장바구니형, 주문하기 버튼 아래 추가 기능 품목 접기/펼치기 기본 접힘, 어드민 물품·금액, 상단 `구매` 메뉴 ON/OFF), Supabase 콘텐츠 반영(실패 시 HTML 기본값 유지)
- `admin/` — 관리자 페이지(`index.html`·`admin.css`·`admin.js`, `noindex`)
- `assets/img/` — 로고, 앱 아이콘, 히어로 포스터
- `assets/video/` — 히어로 배경 영상(`hero-story.mp4`, 1280×720 · 21.5초 · H.264/AAC)

## 콘텐츠 (Supabase)

- 테이블 `trust_cards` — `#news` 기준 카드(배지·제목·설명·버튼 문구·정렬 순서·노출 여부). 읽기는 공개, 쓰기는 관리자 로그인 세션만. `#news`는 PC는 좌우 화살표·점 인디케이터·터치 스와이프, 모바일(900px 이하)은 좌우 화살표 없이 점 인디케이터·터치 스와이프로 1장씩 넘기는 슬라이드이며, 각 카드 상단에 발행일자(`YYYY.MM.DD`)를 표시합니다.
- 테이블 `site_settings` — `hero_title`, `hero_sub`, `hero_badge`, `hero_pos`(left-top·left-center·left-bottom·center-bottom), `solution_badge`, `solution_title`, `sol_1_title`·`sol_1_desc`·`sol_1_tags`, `sol_2_title`·`sol_2_desc`·`sol_2_tags`, `sol_3_title`·`sol_3_desc`·`sol_3_tags`(태그는 쉼표 구분), `order_items_json`(구매 물품 JSON 배열 — `name`, `price`, `unit`, `max_qty`, `visible`), `order_enabled`(상단 `구매` 메뉴 노출 true·false, 기본 true), `feature_enabled`(구매 모달 주문하기 버튼 아래 기능 품목 영역 노출 true·false, 기본 false), `feature_items_json`(추가 기능 품목 JSON 배열 — 같은 형식, 기능 영역 ON이고 노출 품목이 1개 이상일 때만 기본 접힘 상태로 표시), `card_dates_json`(기준 카드 발행일자 JSON 객체 — 키는 `trust_cards.id`, 값 `YYYY.MM.DD`, 없는 카드는 `updated_at` 날짜 표시), `news_badge`, `news_title`, `news_sub`, `news_align`(center·left·right), `cards_align`(left·center), `download_badge`, `download_title`, `contact_badge`, `contact_title`, `contact_sub`, `contact_card_sub`, `contact_tel`, `kakao_url`(카카오톡 상담 링크, 빈 문자열이면 카톡 버튼 숨김), `dl_admin_pc`·`dl_admin_mobile`·`dl_store_pc`·`dl_store_mobile`·`dl_rider_android`·`dl_rider_ios`(프로그램 다운로드 버튼 6종 링크 — 관리자 PC/모바일, 가맹점 PC/모바일, 라이더 안드로이드/아이폰; 빈 문자열로 저장하면 해당 버튼을 숨기고, 키가 없으면 HTML 기본 `href` 유지), `notice_enabled`(true·false), `notice_title`, `notice_body`, `footer_company`, `footer_biz_no`, `footer_ceo`, `footer_tel`, `footer_address`, `footer_copyright`, `footer_depts_json`(부서·담당자 연락처 JSON 배열 — `dept`, `name`, `tel`, 기본 `[]`; 등록된 항목만 사업자 정보 아래 `본사 · 홍길동 1688-1825 | …` 형태로 표시하고 연락처는 `tel:` 링크, 빈 필드는 생략), `network_badge`(기본 `전국 네트워크`), `network_title`, `network_sub`, `network_stats_json`(숫자 배지 JSON 배열 — `value`, `label`; 비면 숨김), `network_regions_json`(지역별 분포 JSON 배열 — `name`, `count`; `count`의 숫자 부분을 최대값 대비 비율로 가로 바 길이 계산, 비면 숨김), `network_cities_json`(운영 거점 도시 문자열 배열; 비면 숨김), `partners_title`(기본 `함께하는 파트너`), `partners_json`(파트너·고객사 이름 문자열 배열 — 첫 화면 아래 마퀴 띠, 없거나 빈 배열이면 띠 전체 숨김). 편집 대상 제목·문구 키가 빈 문자열로 저장되면 홈페이지에서 해당 요소를 숨기고, 로드 중에는 `html.is-hydrating`으로 기본 문구 깜빡임(FOUC)을 가리며 마지막 설정을 `localStorage.raetive_settings_cache`에 캐시해 새로고침 때도 빈 문구가 번쩍이지 않습니다.
- 관리자: https://platform2416.github.io/raetive-platform/admin/ — 아이디(`admin`)·비밀번호로 로그인. 섹션 패널은 홈페이지 위→아래 순서(맨 위 문의 접수 내역(상단 `문의 접수 내역` 버튼과 연결) → 공지 → ① 첫 화면 → ①-2 구매 물품·금액(구매 메뉴 ON/OFF + 추가 기능 품목) → ② 핵심 기능 → ③ 플랫폼 기준 → ④ 전국 네트워크(숫자 배지·지역별 분포·운영 거점 도시·파트너 이름) → ⑤ 다운로드·문의 → ⑥ 하단 정보(사업자 정보 + 부서·담당자 연락처 추가/수정/삭제) → ⑦ 비밀번호 변경)의 아코디언이며 처음에는 모두 접혀 있습니다.

## 문의·다운로드

- 새 문의 폰 푸시 알림: 사이트 스크립트가 아니라 Supabase DB 트리거(`public.notify_inquiry_push`, 트리거 `trg_inquiry_push`, `after insert on public.inquiries`)가 `net.http_post`로 ntfy(`https://ntfy.sh`, 토픽 `raetive-inq-iwgt16bij4zd`)에 발송합니다. 브라우저에서는 ntfy를 호출하지 않습니다.
- 대표번호: 1688-1825 (`tel:16881825`, 관리자에서 변경 가능)
- 다운로드 링크: 관리자 PC·가맹점 PC(.msi), 래티브 라이더(Android/iOS), 래티브 가맹점(Android) — 어드민 ⑤ 다운로드·문의에서 6종 링크를 편집할 수 있고, 비우고 저장하면 해당 버튼이 숨김
- 모바일(≤900px) 히어로: `100svh` 다크 네이비(`#0a1120`) 배경 위에 16:9 영상 프레임을 좌우 잘림 없이(on `width:100%`, `aspect-ratio:16/9`, 상·하 `mask-image` 페이드) 배치하고 그 아래에 문구
