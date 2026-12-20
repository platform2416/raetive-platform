# 래티브플랫폼 대표 홈페이지

배달대행 프로그램 개발·공급 본사 **래티브플랫폼**의 단일 대표 홈페이지입니다.
GitHub Pages: https://platform2416.github.io/raetive-platform/

## 구성

- `index.html` — 단일 페이지 (히어로 · 핵심 솔루션 · 도입 플랜/결제 · 프로그램 다운로드 · 문의 · 푸터)
- `assets/css/style.css` — 다크 네이비/블랙 + 시안·골드 테마, 모바일 반응형
- `assets/js/config.js` — 결제·상담 설정 (`tossClientKey`에 토스페이먼츠 클라이언트 키를 넣으면 카드 결제창이 바로 호출됩니다)
- `assets/js/app.js` — 모달, 토스페이먼츠 v2 결제 연동, 문의 폼(문자·전화·복사)
- `assets/img/` — 로고, 앱 아이콘

## 결제 연동

1. `assets/js/config.js`의 `tossClientKey`에 토스페이먼츠 클라이언트 키(테스트 `test_ck_...` / 실서비스 `live_ck_...`)를 입력합니다.
2. 토스페이먼츠 개발자센터에 등록한 결제 성공/실패 URL은 `https://platform2416.github.io/raetive-platform/` 기준으로 설정합니다.
3. 키가 비어 있으면 카드 결제 버튼은 상담·계좌 안내 모달로 동작합니다.

## 문의·다운로드

- 대표번호: 1688-1825 (`tel:16881825`, `sms:16881825`)
- 다운로드 링크: 관리자 PC·가맹점 PC(.msi), 래티브 라이더(Android/iOS), 래티브 가맹점(Android)
