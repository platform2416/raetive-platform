# 래티브플랫폼 대표 홈페이지

배달대행 프로그램 개발·공급 본사 **래티브플랫폼**의 단일 대표 홈페이지입니다.
GitHub Pages: https://platform2416.github.io/raetive-platform/

## 구성

- `index.html` — 단일 페이지 (히어로·주문 박스 · 핵심 솔루션 · 신뢰할 수 있는 플랫폼 기준 · 프로그램 다운로드 · 문의 · 푸터)
- `assets/css/style.css` — 다크 네이비/블랙 + 시안·골드 테마, 모바일 반응형
- `assets/js/config.js` — 상담 연락처·Supabase 공개 키 설정
- `assets/js/app.js` — 안내 모달(이용약관·개인정보처리방침·환불 규정), 문의 폼(문자·전화·복사), Supabase 콘텐츠 반영(실패 시 HTML 기본값 유지)
- `admin/` — 관리자 페이지(`index.html`·`admin.css`·`admin.js`, `noindex`)
- `assets/img/` — 로고, 앱 아이콘

## 콘텐츠 (Supabase)

- 테이블 `trust_cards` — `#news` 카드(배지·제목·설명·버튼 문구·정렬 순서·노출 여부). 읽기는 공개, 쓰기는 관리자 로그인 세션만.
- 테이블 `site_settings` — `hero_title`, `hero_sub`, `hero_badge`, `solution_badge`, `news_badge`, `download_badge`, `contact_badge`, `hero_pos`(left-top·left-center·left-bottom·center-bottom), `news_title`, `news_sub`, `news_align`(center·left·right), `cards_align`(left·center), `contact_tel`, `notice_enabled`(true·false), `notice_title`, `notice_body`, `footer_company`, `footer_biz_no`, `footer_ceo`, `footer_tel`, `footer_address`, `footer_copyright`.
- 관리자: https://platform2416.github.io/raetive-platform/admin/ — 이메일 인증코드(OTP) 또는 비밀번호로 로그인, 로그인 후 비밀번호 설정·변경 가능.

## 문의·다운로드

- 대표번호: 1688-1825 (`tel:16881825`, `sms:16881825`, 관리자에서 변경 가능)
- 다운로드 링크: 관리자 PC·가맹점 PC(.msi), 래티브 라이더(Android/iOS), 래티브 가맹점(Android)
