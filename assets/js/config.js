/* 래티브플랫폼 결제·문의 설정
 * - tossClientKey: 토스페이먼츠 개발자센터에서 발급받은 클라이언트 키
 *   (테스트: test_ck_..., 실서비스: live_ck_...)
 *   값을 비워 두면 카드 결제 버튼은 상담·계좌 안내 모달로 동작합니다.
 * - successUrl / failUrl 을 비워 두면 현재 페이지 주소를 기준으로 자동 구성됩니다.
 */
window.RAETIVE_CONFIG = {
  company: "래티브플랫폼",
  tel: "1688-1825",
  telLink: "tel:16881825",
  smsLink: "sms:16881825",
  tossClientKey: "",
  successUrl: "",
  failUrl: ""
};
