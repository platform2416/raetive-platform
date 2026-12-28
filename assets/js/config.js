/* 래티브플랫폼 공통 설정 */
window.RAETIVE_CONFIG = {
  company: "래티브플랫폼",
  tel: "1688-1825",
  telLink: "tel:16881825",

  /* Supabase (공개용 publishable 키 — 쓰기 권한은 로그인 세션에만 있음) */
  supabaseUrl: "https://rymdohsxvmvraeysvcxa.supabase.co",
  supabaseKey: "sb_publishable_dmJqXqvmH9TLnmOwd0Pdug_qnND4O3e",
  adminEmail: "platform2416@gmail.com",

  /* 포트원 V2 테스트 결제 (KG이니시스 테스트 채널 INIpayTest · 실제 청구 없음)
     · storeId·channelKey는 포트원 공개 식별자이며 비밀키가 아님
     · orderName은 KG이니시스 주문명 40바이트 제한에 맞춘 값 */
  portone: {
    storeId: "store-a25a0302-69d3-4b09-aeb7-84039b2e609a",
    channelKey: "channel-key-75adbe1d-9136-44d0-bfa3-2259284c451d",
    orderName: "래티브플랫폼 기본형(테스트)",
    totalAmount: 1000
  }
};
