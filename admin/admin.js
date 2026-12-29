/* =========================================================
   래티브플랫폼 — 관리자
   · 비밀번호 로그인
   · 아코디언 섹션(초기 모두 접힘 · 클릭 시 펼침)
   · site_settings(첫 화면 · 핵심 기능 · 기준 섹션 · 다운로드·문의 · 하단 정보) 수정
   · trust_cards(기준 카드) 추가·수정·삭제·정렬·노출
   · 비밀번호 변경
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.RAETIVE_CONFIG || {};
  var DEFAULT_ID = "admin";
  var DEFAULT_EMAIL = CFG.adminEmail || "platform2416@gmail.com";
  var HINT_SALT = "|raetive-admin-hint-v1";
  var HINT_KEYS = ["admin_hint_question", "admin_hint_answer_hash"];

  /* 비밀번호 재설정 메일 링크로 들어왔는지 (URL 해시·쿼리의 type=recovery).
     supabase-js가 URL 토큰을 처리하며 해시를 지우기 전에 미리 읽어 둔다. */
  function detectRecoveryInUrl() {
    try {
      var hp = new URLSearchParams(String(window.location.hash || "").replace(/^#/, ""));
      var sp = new URLSearchParams(String(window.location.search || "").replace(/^\?/, ""));
      return hp.get("type") === "recovery" || sp.get("type") === "recovery";
    } catch (err) { return false; }
  }
  var recoveryPending = detectRecoveryInUrl();
  var inReset = false;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- 화면 요소 ---------- */
  var loginView = $("#loginView");
  var adminView = $("#adminView");
  var loginMsg = $("#loginMsg");
  var logoutBtn = $("#logoutBtn");
  var logoutBtn2 = $("#logoutBtn2");
  var userEmail = $("#userEmail");
  var toastEl = $("#toast");

  var pwForm = $("#pwForm");
  var pwEmail = $("#pwEmail");
  var pwPassword = $("#pwPassword");
  var pwLoginBtn = $("#pwLoginBtn");

  var pwChangeForm = $("#pwChangeForm");
  var newPassword = $("#newPassword");
  var newPassword2 = $("#newPassword2");
  var pwSaveBtn = $("#pwSaveBtn");
  var pwChangeMsg = $("#pwChangeMsg");

  var findToggleBtn = $("#findToggleBtn");
  var findView = $("#findView");
  var findForm = $("#findForm");
  var findQuestion = $("#findQuestion");
  var findAnswer = $("#findAnswer");
  var findCheckBtn = $("#findCheckBtn");
  var findMsg = $("#findMsg");
  var findResult = $("#findResult");
  var findIdText = $("#findIdText");
  var findEmailText = $("#findEmailText");
  var sendResetBtn = $("#sendResetBtn");
  var resetMailMsg = $("#resetMailMsg");
  var findCloseBtn = $("#findCloseBtn");

  var resetView = $("#resetView");
  var resetPwForm = $("#resetPwForm");
  var resetPw1 = $("#resetPw1");
  var resetPw2 = $("#resetPw2");
  var resetPwSaveBtn = $("#resetPwSaveBtn");
  var resetPwMsg = $("#resetPwMsg");
  var resetBackBtn = $("#resetBackBtn");

  var hintForm = $("#hintForm");
  var hintQuestion = $("#hintQuestion");
  var hintAnswer = $("#hintAnswer");
  var hintStatus = $("#hintStatus");
  var hintSaveBtn = $("#hintSaveBtn");
  var hintMsg = $("#hintMsg");

  var settingsForms = $all("form.js-settings-form");

  var cardsList = $("#cardsList");
  var cardsEmpty = $("#cardsEmpty");
  var addCardBtn = $("#addCardBtn");

  var footerForm = $("#footerForm");
  var footerSaveBtn = $("#footerSaveBtn");
  var footerMsg = $("#footerMsg");
  var footerFixBtn = $("#footerFixBtn");
  var footerDeptsList = $("#footerDeptsList");
  var footerDeptsEmpty = $("#footerDeptsEmpty");
  var addFooterDeptBtn = $("#addFooterDeptBtn");
  var footerDepts = [];

  var noticeForm = $("#noticeForm");
  var nEnabled = $("#nEnabled");
  var nTitle = $("#nTitle");
  var nBody = $("#nBody");
  var nImageFile = $("#nImageFile");
  var noticeImagePreview = $("#noticeImagePreview");
  var noticeImageThumb = $("#noticeImageThumb");
  var noticeImageMeta = $("#noticeImageMeta");
  var noticeImageRemoveBtn = $("#noticeImageRemoveBtn");
  var noticeImageHint = $("#noticeImageHint");
  var nStartDate = $("#nStartDate");
  var nEndDate = $("#nEndDate");
  var noticePeriodClearBtn = $("#noticePeriodClearBtn");
  var noticeSaveBtn = $("#noticeSaveBtn");
  var noticeFixBtn = $("#noticeFixBtn");
  var noticeMsg = $("#noticeMsg");
  var noticeImageData = "";

  var orderItemsList = $("#orderItemsList");
  var orderItemsEmpty = $("#orderItemsEmpty");
  var oEnabled = $("#oEnabled");
  var addOrderItemBtn = $("#addOrderItemBtn");
  var orderItemsFixBtn = $("#orderItemsFixBtn");
  var orderItemsSaveBtn = $("#orderItemsSaveBtn");
  var orderItemsSaveBtnTop = $("#orderItemsSaveBtnTop");
  var orderItemsMsg = $("#orderItemsMsg");

  var featureItemsList = $("#featureItemsList");
  var featureItemsEmpty = $("#featureItemsEmpty");
  var fEnabled = $("#fEnabled");
  var addFeatureItemBtn = $("#addFeatureItemBtn");
  var featureItemsFixBtn = $("#featureItemsFixBtn");
  var featureItemsSaveBtn = $("#featureItemsSaveBtn");
  var featureItemsSaveBtnTop = $("#featureItemsSaveBtnTop");
  var featureItemsMsg = $("#featureItemsMsg");

  var networkForm = $("#networkForm");
  var networkMsg = $("#networkMsg");
  var networkSaveBtn = $("#networkSaveBtn");
  var networkFixBtn = $("#networkFixBtn");
  var networkStatsList = $("#networkStatsList");
  var networkStatsEmpty = $("#networkStatsEmpty");
  var addNetworkStatBtn = $("#addNetworkStatBtn");
  var networkRegionsList = $("#networkRegionsList");
  var networkRegionsEmpty = $("#networkRegionsEmpty");
  var addNetworkRegionBtn = $("#addNetworkRegionBtn");
  var networkCitiesList = $("#networkCitiesList");
  var networkCitiesEmpty = $("#networkCitiesEmpty");
  var addNetworkCityBtn = $("#addNetworkCityBtn");
  var sPartners = $("#sPartners");
  var networkStats = [];
  var networkRegions = [];
  var networkCities = [];

  var inquiriesWrap = $(".inquiries-wrap");
  var inquiriesList = $("#inquiriesList");
  var inquiriesEmpty = $("#inquiriesEmpty");
  var inquiriesMsg = $("#inquiriesMsg");
  var inquiriesRefreshBtn = $("#inquiriesRefreshBtn");
  var inquiriesCount = $("#inquiriesCount");
  var inquiriesTopBtn = $("#inquiriesTopBtn");
  var inquiriesTopCount = $("#inquiriesTopCount");
  var inquiriesPanel = $('[data-admin-section="inquiries"]');
  var inquiries = [];
  var inquiriesLoaded = false;

  var ORDER_DEFAULT_ITEMS = [
    { name: "카드단말기", price: 37600, unit: "1대", max_qty: 99, visible: true },
    { name: "조끼 유니폼", price: 35700, unit: "1벌", max_qty: 99, visible: true }
  ];
  var orderItems = [];
  var featureItems = [];

  var SETTING_DEFAULTS = {
    hero_badge: "전국 배달대행 플랫폼",
    solution_badge: "핵심 기능",
    solution_title: "현장에 꼭 필요한 기능만\n담았습니다",
    sol_1_title: "지사장님을 위한 운영",
    sol_1_desc: "피크타임 랙 없는 실시간 배차부터 자동 입출금·원천세·부가세 정산까지 휴대폰 하나로 관리합니다.",
    sol_1_tags: "실시간 배차, 자동 입출금, 원천세·부가세 정산",
    sol_2_title: "사장님을 위한 접수",
    sol_2_desc: "매장 업무에만 집중할 수 있도록 주문앱·POS 연동, 배달 현황과 매출 확인을 쉽고 빠르게 지원합니다.",
    sol_2_tags: "주문앱·POS 연동, 배달 현황 확인, 매출 한눈에",
    sol_3_title: "라이더님을 위한 운행",
    sol_3_desc: "한눈에 들어오는 콜 수락, 최적 동선 안내, 투명한 완료콜 실시간 수익 정산으로 땀의 가치를 지킵니다.",
    sol_3_tags: "간편 콜 수락, 최적 동선 안내, 실시간 수익 정산",
    news_badge: "플랫폼 기준",
    network_badge: "전국 네트워크",
    network_title: "전국을 촘촘히 잇는 배송 네트워크",
    network_sub: "수도권부터 제주까지 — 래티브 지사·가맹점이 전국 어디서나 함께합니다.",
    partners_title: "함께하는 파트너",
    download_badge: "다운로드",
    download_title: "프로그램 다운로드",
    contact_badge: "문의",
    contact_title: "문의·상담 접수",
    contact_sub: "남겨 주시면 평일 09:00~18:00 사이에 연락드립니다.",
    contact_card_sub: "전화로 편하게 문의해 주세요.",
    kakao_url: "https://open.kakao.com/o/sqZhHn2i",
    dl_admin_pc: "https://kr1-api-object-storage.nhncloudservice.com/v1/AUTH_48e06a0054f64ce59ccecad5506a6a40/production-deploy/Infra/PcAppSetupRactiveDelivery.msi",
    dl_admin_mobile: "https://play.google.com/store/apps/details?id=ractive.companyuser.mobileapp",
    dl_store_pc: "https://kr1-api-object-storage.nhncloudservice.com/v1/AUTH_48e06a0054f64ce59ccecad5506a6a40/production-deploy/Infra/RactiveShopPcSetup.msi",
    dl_store_mobile: "https://play.google.com/store/apps/details?id=ractive.shopuser.mobileapp",
    dl_rider_android: "https://play.google.com/store/apps/details?id=ractive.driver.mobileapp",
    dl_rider_ios: "https://apps.apple.com/kr/app/id6801440073",
    hero_pos: "left-center",
    news_align: "center",
    cards_align: "left"
  };

  var FOOTER_FIELDS = [
    { sel: "#fCompany", key: "footer_company", def: "래티브플랫폼" },
    { sel: "#fBizNo", key: "footer_biz_no", def: "등록 예정" },
    { sel: "#fCeo", key: "footer_ceo", def: "윤중현" },
    { sel: "#fTel", key: "footer_tel", def: "1688-1825" },
    { sel: "#fAddress", key: "footer_address", def: "사업장 주소 입력" },
    { sel: "#fCopyright", key: "footer_copyright", def: "© 2026 래티브플랫폼." }
  ];

  pwEmail.value = DEFAULT_ID;

  /* ---------- 공통 메시지 ---------- */
  var toastTimer = null;
  function toast(msg, isError) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.toggle("is-error", !!isError);
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2800);
  }
  function setMsg(node, text, kind) {
    if (!node) return;
    node.textContent = text || "";
    node.hidden = !text;
    node.classList.toggle("is-error", kind === "error");
    node.classList.toggle("is-ok", kind === "ok");
  }
  function setBusy(btn, busy) { if (btn) btn.disabled = !!busy; }

  /* ---------- 한국어 맞춤법·띄어쓰기 교정 (외부 API 없이 브라우저 내 처리) ---------- */
  var SPELL_WORD_FIXES = [
    ["관재", "관제"],
    ["맟춤", "맞춤"],
    ["어떻케", "어떻게"],
    ["어떻해", "어떡해"],
    ["그렇케", "그렇게"],
    ["이렇케", "이렇게"],
    ["저렇케", "저렇게"],
    ["몇일", "며칠"],
    ["금새", "금세"],
    ["어의없", "어이없"],
    ["역활", "역할"],
    ["오랫만", "오랜만"],
    ["웬지", "왠지"],
    ["왠일", "웬일"],
    ["할께", "할게"],
    ["될께", "될게"],
    ["뵈요", "봬요"],
    ["일일히", "일일이"],
    ["틈틈히", "틈틈이"],
    ["곰곰히", "곰곰이"],
    ["깨끗히", "깨끗이"],
    ["서슴치", "서슴지"],
    ["갯수", "개수"],
    ["댓가", "대가"],
    ["설겆이", "설거지"],
    ["담궈", "담가"],
    ["요세", "요새"],
    ["희안", "희한"]
  ];
  var SPELL_SPACE_RULES = [
    /* 고유·업계 용어는 유지(띄어 쓴 표기만 통일) */
    [/모바일\s*관제/g, "모바일 관제"],
    [/배달\s*대행/g, "배달대행"],
    [/래티브\s*플랫폼/g, "래티브플랫폼"],
    [/실\s*시간/g, "실시간"],
    /* 의존명사: 수 */
    [/([가-힣])수\s*있/g, "$1 수 있"],
    [/([가-힣])수\s*없/g, "$1 수 없"],
    /* 의존명사: 것 (이것·저것·그것·이것저것 등은 제외) */
    [/(할|될|된|하는|되는|있는|없는|같은|좋은|많은|다른|어떤|그런|이런|저런|모든|한)것/g, "$1 것"],
    /* 의존명사: 중 (~하는 중) */
    [/(배달|운행|운영|작업|점검|회의|통화|상담|준비|진행|설치|수정|처리|사용|접수|모집|영업|가동|이용|테스트|업데이트|개편)중(?=[이인에으로입\s.,!?~]|$)/g, "$1 중"]
  ];
  var SPELL_DUNG_KEEP = /(평등|불평등|고등|중등|초등|동등|대등|열등|우등|상등|하등|부등|특등|균등)$/;

  function fixKoreanSpelling(text) {
    if (text == null) return "";
    var out = String(text);
    var i;
    for (i = 0; i < SPELL_WORD_FIXES.length; i++) {
      out = out.split(SPELL_WORD_FIXES[i][0]).join(SPELL_WORD_FIXES[i][1]);
    }
    for (i = 0; i < SPELL_SPACE_RULES.length; i++) {
      out = out.replace(SPELL_SPACE_RULES[i][0], SPELL_SPACE_RULES[i][1]);
    }
    /* 의존명사: 등 (평등·고등·동등 같은 단어는 그대로) */
    out = out.replace(/([가-힣])등(을|에|의|이|과|와|으로|도|은|는)/g, function (match, prev, tail, offset, whole) {
      var ctx = whole.slice(Math.max(0, offset - 1), offset + 2);
      if (SPELL_DUNG_KEEP.test(ctx)) return match;
      return prev + " 등" + tail;
    });
    /* 문장부호·공백 정리 */
    out = out.replace(/[ \t]+/g, " ");
    out = out.replace(/\s+([,.!?])/g, "$1");
    out = out.replace(/,\s*,+/g, ",");
    out = out.replace(/[ \t]+\n/g, "\n");
    out = out.replace(/[ \t]*\n[ \t]*/g, "\n");
    out = out.replace(/\n{3,}/g, "\n\n");
    out = out.trim();
    return out;
  }
  /* 테스트·검증에서도 호출할 수 있게 공개 */
  window.fixKoreanSpelling = fixKoreanSpelling;

  function isSpellField(node) {
    if (!node || node.disabled || node.readOnly) return false;
    var tag = node.tagName;
    if (tag === "TEXTAREA") return true;
    if (tag !== "INPUT") return false;
    var type = (node.getAttribute("type") || "text").toLowerCase();
    if (["text", "search", "tel", "url", "email"].indexOf(type) === -1) return false;
    if (node.getAttribute("data-field") === "sort_order" || node.getAttribute("data-field") === "card_date") return false;
    return true;
  }

  function fixSpellingIn(form, scope) {
    if (!form) return 0;
    var fields = $all("input, textarea", scope || form).filter(isSpellField);
    var changed = 0;
    fields.forEach(function (field) {
      var before = field.value;
      var after = fixKoreanSpelling(before);
      if (after !== before) {
        field.value = after;
        changed++;
      }
    });
    if (changed > 0) toast(changed + "곳 교정했습니다. 확인 후 저장해 주세요.");
    else toast("교정할 부분이 없습니다.");
    return changed;
  }

  function translateAuthError(err) {
    var s = String((err && (err.message || err.error_description || err.msg || err.msg)) || "");
    if (/Invalid login credentials/i.test(s)) return "아이디 또는 비밀번호가 올바르지 않습니다.";
    if (/Email logins are disabled|Email not confirmed/i.test(s)) return "이메일 로그인이 허용되지 않았습니다.";
    if (/Signups not allowed|Signup.*disabled/i.test(s)) return "등록된 관리자 계정이 아닙니다.";
    if (/rate limit|too many|security purposes/i.test(s)) return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    if (/Password should be/i.test(s)) return "비밀번호는 6자 이상이어야 합니다.";
    if (/Auth session missing/i.test(s)) return "로그인 세션이 없습니다. 다시 로그인해 주세요.";
    if (/Failed to fetch|NetworkError|Load failed|fetch/i.test(s)) return "네트워크 연결을 확인해 주세요.";
    return s || "요청을 처리하지 못했습니다.";
  }

  /* ---------- Supabase 연결 ---------- */
  if (!window.supabase || typeof window.supabase.createClient !== "function" || !CFG.supabaseUrl || !CFG.supabaseKey) {
    setMsg(loginMsg, "로그인 모듈을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.", "error");
    return;
  }
  var sbFetch = function (input, init) {
    var opts = {};
    if (init) {
      for (var k in init) { if (Object.prototype.hasOwnProperty.call(init, k)) opts[k] = init[k]; }
    }
    opts.cache = "no-store";
    return window.fetch(input, opts);
  };
  var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    global: { fetch: sbFetch }
  });

  /* ---------- 로그인 ---------- */
  pwForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var rawId = pwEmail.value.trim();
    var pw = pwPassword.value;
    if (!rawId || !pw) { setMsg(loginMsg, "아이디와 비밀번호를 입력해 주세요.", "error"); return; }
    var mappedEmail;
    if (rawId.toLowerCase() === DEFAULT_ID) {
      mappedEmail = DEFAULT_EMAIL;
    } else if (rawId.indexOf("@") !== -1) {
      mappedEmail = rawId;
    } else {
      setMsg(loginMsg, "아이디 또는 비밀번호가 올바르지 않습니다.", "error");
      return;
    }
    setBusy(pwLoginBtn, true);
    setMsg(loginMsg, "로그인하는 중…", "");
    sb.auth.signInWithPassword({ email: mappedEmail, password: pw })
      .then(function (res) {
        setBusy(pwLoginBtn, false);
        if (res.error) { setMsg(loginMsg, translateAuthError(res.error), "error"); return; }
        pwPassword.value = "";
        applySession(res.data && res.data.session);
      }, function (err) {
        setBusy(pwLoginBtn, false);
        setMsg(loginMsg, translateAuthError(err), "error");
      });
  });

  /* ---------- 세션 ---------- */
  var currentSession = null;

  function resetLoginForms() {
    pwPassword.value = "";
    newPassword.value = "";
    newPassword2.value = "";
    $all(".inline-msg").forEach(function (node) { setMsg(node, "", ""); });
    setMsg(loginMsg, "", "");
    if (findView) closeFindView();
  }

  function applySession(session) {
    var loggedIn = !!(session && session.user);
    var wasLoggedIn = !adminView.hidden;
    currentSession = loggedIn ? session : null;

    /* 비밀번호 재설정 링크로 들어온 경우: 관리자 화면 대신 새 비밀번호 정하기만 띄운다 */
    if (inReset || recoveryPending) {
      loginView.hidden = true;
      adminView.hidden = true;
      logoutBtn.hidden = true;
      return;
    }

    loginView.hidden = loggedIn;
    adminView.hidden = !loggedIn;
    logoutBtn.hidden = !loggedIn;

    if (loggedIn) {
      var userMail = session.user.email || DEFAULT_EMAIL;
      userEmail.textContent = (userMail === DEFAULT_EMAIL) ? DEFAULT_ID : userMail;
      if (!wasLoggedIn) {
        resetLoginForms();
        fillFooter({});
        loadSettings();
        loadCards();
        loadInquiries();
      }
    } else if (wasLoggedIn) {
      cards = [];
      inquiries = [];
      inquiriesLoaded = false;
      renderInquiries();
      if (inquiriesMsg) setMsg(inquiriesMsg, "", "");
      resetLoginForms();
    }
  }

  function logout() {
    sb.auth.signOut().then(function () {
      applySession(null);
      toast("로그아웃했습니다.");
    }, function () {
      applySession(null);
    });
  }
  logoutBtn.addEventListener("click", logout);
  logoutBtn2.addEventListener("click", logout);

  sb.auth.onAuthStateChange(function (event, session) {
    if (event === "PASSWORD_RECOVERY") recoveryPending = true;
    setTimeout(function () {
      applySession(session);
      maybeShowReset();
    }, 0);
  });
  sb.auth.getSession().then(function (res) {
    applySession(res && res.data && res.data.session);
    maybeShowReset();
  }, function () {
    applySession(null);
    maybeShowReset();
  });

  /* ---------- 비밀번호 설정·변경 ---------- */
  pwChangeForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var p1 = newPassword.value;
    var p2 = newPassword2.value;
    if (p1.length < 6) {
      setMsg(pwChangeMsg, "비밀번호는 6자 이상으로 입력해 주세요.", "error");
      newPassword.focus();
      return;
    }
    if (p1 !== p2) {
      setMsg(pwChangeMsg, "두 비밀번호가 서로 다릅니다.", "error");
      newPassword2.focus();
      return;
    }
    setBusy(pwSaveBtn, true);
    setMsg(pwChangeMsg, "저장 중…", "");
    sb.auth.updateUser({ password: p1 }).then(function (res) {
      setBusy(pwSaveBtn, false);
      if (res.error) {
        setMsg(pwChangeMsg, translateAuthError(res.error), "error");
        return;
      }
      newPassword.value = "";
      newPassword2.value = "";
      setMsg(pwChangeMsg, "비밀번호를 저장했습니다. 다음부터 비밀번호로 로그인할 수 있습니다.", "ok");
      toast("비밀번호를 저장했습니다.");
    }, function (err) {
      setBusy(pwSaveBtn, false);
      setMsg(pwChangeMsg, translateAuthError(err), "error");
    });
  });

  /* ---------- 아이디·비번 찾기 힌트: 답 정규화 · SHA-256 해시 ---------- */
  /* 정규화: trim → 소문자 → 모든 공백 제거 */
  function normalizeHintAnswer(value) {
    return String(value == null ? "" : value).trim().toLowerCase().replace(/\s+/g, "");
  }
  function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle || typeof window.crypto.subtle.digest !== "function" || typeof window.TextEncoder !== "function") {
      return Promise.reject(new Error("SHA256_UNAVAILABLE"));
    }
    var bytes = new TextEncoder().encode(String(text));
    return window.crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
      var arr = new Uint8Array(buf);
      var out = "";
      for (var i = 0; i < arr.length; i++) out += ("0" + arr[i].toString(16)).slice(-2);
      return out;
    });
  }
  function hintAnswerHash(answer) {
    return sha256Hex(normalizeHintAnswer(answer) + HINT_SALT);
  }
  /* 테스트·검증에서도 호출할 수 있게 공개 */
  window.raetiveHintNormalize = normalizeHintAnswer;
  window.raetiveHintHash = hintAnswerHash;

  /* ---------- 아이디·비밀번호 찾기 (로그인 화면 · 힌트) ---------- */
  var findHintHash = "";
  var findBusy = false;

  function resetFindView() {
    findHintHash = "";
    if (findAnswer) { findAnswer.value = ""; findAnswer.disabled = false; }
    if (findQuestion) findQuestion.textContent = "";
    if (findForm) findForm.hidden = true;
    if (findResult) findResult.hidden = true;
    setMsg(findMsg, "", "");
    setMsg(resetMailMsg, "", "");
    setBusy(findCheckBtn, false);
    findBusy = false;
  }

  function closeFindView() {
    if (findView) findView.hidden = true;
    if (findToggleBtn) findToggleBtn.setAttribute("aria-expanded", "false");
    resetFindView();
  }

  function loadFindHint() {
    resetFindView();
    setMsg(findMsg, "힌트를 불러오는 중…", "");
    sb.from("site_settings").select("key,value").in("key", HINT_KEYS).then(function (res) {
      if (!findView || findView.hidden) return;
      if (res && res.error) {
        setMsg(findMsg, "힌트를 불러오지 못했어요. " + translateAuthError(res.error), "error");
        return;
      }
      var map = {};
      ((res && res.data) || []).forEach(function (r) { if (r && r.key) map[r.key] = r.value; });
      var q = map.admin_hint_question != null ? String(map.admin_hint_question).trim() : "";
      var h = map.admin_hint_answer_hash != null ? String(map.admin_hint_answer_hash).trim().toLowerCase() : "";
      if (!q || !h) {
        /* 힌트가 아직 없을 때: 안내하고 입력 막기 */
        findAnswer.disabled = true;
        setMsg(findMsg, "관리자 힌트가 아직 설정되지 않았습니다.", "");
        return;
      }
      findHintHash = h;
      findQuestion.textContent = q;
      findAnswer.disabled = false;
      findForm.hidden = false;
      setMsg(findMsg, "", "");
      if (findAnswer.focus) findAnswer.focus();
    }, function (err) {
      if (!findView || findView.hidden) return;
      setMsg(findMsg, "힌트를 불러오지 못했어요. " + translateAuthError(err), "error");
    });
  }

  if (findToggleBtn) {
    findToggleBtn.addEventListener("click", function () {
      var open = findView.hidden;
      findView.hidden = !open;
      findToggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) loadFindHint();
      else resetFindView();
    });
  }
  if (findCloseBtn) {
    findCloseBtn.addEventListener("click", function () { closeFindView(); });
  }
  if (findForm) {
    findForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (findBusy) return;
      if (!findHintHash) { setMsg(findMsg, "관리자 힌트가 아직 설정되지 않았습니다.", ""); return; }
      var raw = findAnswer.value;
      if (!normalizeHintAnswer(raw)) {
        setMsg(findMsg, "힌트 답을 입력해 주세요.", "error");
        findAnswer.focus();
        return;
      }
      findBusy = true;
      setBusy(findCheckBtn, true);
      setMsg(findMsg, "확인 중…", "");
      hintAnswerHash(raw).then(function (hash) {
        findBusy = false;
        setBusy(findCheckBtn, false);
        if (!findView || findView.hidden) return;
        if (hash !== findHintHash) {
          setMsg(findMsg, "힌트 답이 맞지 않습니다.", "error");
          if (findAnswer.select) findAnswer.select();
          else findAnswer.focus();
          return;
        }
        /* 성공: 답·해시는 남기지 않는다 */
        findAnswer.value = "";
        findHintHash = "";
        findForm.hidden = true;
        setMsg(findMsg, "", "");
        if (findIdText) findIdText.textContent = DEFAULT_ID;
        if (findEmailText) findEmailText.textContent = DEFAULT_EMAIL;
        setMsg(resetMailMsg, "", "");
        findResult.hidden = false;
        toast("힌트 답이 맞습니다.");
      }, function () {
        findBusy = false;
        setBusy(findCheckBtn, false);
        setMsg(findMsg, "이 브라우저에서는 힌트를 확인할 수 없어요. 최신 브라우저에서 다시 열어 주세요.", "error");
      });
    });
  }
  if (sendResetBtn) {
    sendResetBtn.addEventListener("click", function () {
      setBusy(sendResetBtn, true);
      setMsg(resetMailMsg, "메일을 보내는 중…", "");
      sb.auth.resetPasswordForEmail(DEFAULT_EMAIL, { redirectTo: window.location.origin + window.location.pathname })
        .then(function (res) {
          setBusy(sendResetBtn, false);
          if (res && res.error) {
            setMsg(resetMailMsg, "메일을 보내지 못했어요. " + translateAuthError(res.error), "error");
            return;
          }
          setMsg(resetMailMsg, DEFAULT_EMAIL + " 메일함으로 재설정 링크를 보냈습니다. 메일에서 링크를 누르면 새 비밀번호를 정할 수 있어요.", "");
          toast("재설정 메일을 보냈습니다.");
        }, function (err) {
          setBusy(sendResetBtn, false);
          setMsg(resetMailMsg, "메일을 보내지 못했어요. " + translateAuthError(err), "error");
        });
    });
  }

  /* ---------- 새 비밀번호 정하기 (재설정 메일 링크 · PASSWORD_RECOVERY) ---------- */
  function showResetView() {
    inReset = true;
    resetPw1.value = "";
    resetPw2.value = "";
    setMsg(resetPwMsg, "", "");
    if (!currentSession) {
      setMsg(resetPwMsg, "재설정 링크가 만료됐어요. 로그인 화면의 [아이디·비밀번호가 기억나지 않아요]에서 메일을 다시 받아 주세요.", "error");
    }
    resetView.hidden = false;
    loginView.hidden = true;
    adminView.hidden = true;
    logoutBtn.hidden = true;
    if (resetPw1.focus) resetPw1.focus();
  }

  function maybeShowReset() {
    if (!recoveryPending) return;
    recoveryPending = false;
    showResetView();
  }

  function exitReset() {
    inReset = false;
    recoveryPending = false;
    resetView.hidden = true;
    resetPw1.value = "";
    resetPw2.value = "";
    setMsg(resetPwMsg, "", "");
    try {
      if (window.history && window.history.replaceState) {
        var sp = new URLSearchParams(window.location.search || "");
        sp.delete("type");
        var qs = sp.toString();
        window.history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : ""));
      }
    } catch (e) {}
    applySession(currentSession);
  }

  if (resetPwForm) {
    resetPwForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var p1 = resetPw1.value;
      var p2 = resetPw2.value;
      if (p1.length < 6) {
        setMsg(resetPwMsg, "비밀번호는 6자 이상으로 입력해 주세요.", "error");
        resetPw1.focus();
        return;
      }
      if (p1 !== p2) {
        setMsg(resetPwMsg, "두 비밀번호가 서로 다릅니다.", "error");
        resetPw2.focus();
        return;
      }
      if (!currentSession) {
        setMsg(resetPwMsg, "재설정 링크가 만료됐어요. 로그인 화면의 [아이디·비밀번호가 기억나지 않아요]에서 메일을 다시 받아 주세요.", "error");
        return;
      }
      setBusy(resetPwSaveBtn, true);
      setMsg(resetPwMsg, "저장 중…", "");
      sb.auth.updateUser({ password: p1 }).then(function (res) {
        setBusy(resetPwSaveBtn, false);
        if (res && res.error) {
          setMsg(resetPwMsg, translateAuthError(res.error), "error");
          return;
        }
        exitReset();
        toast("비밀번호를 바꿨어요.");
      }, function (err) {
        setBusy(resetPwSaveBtn, false);
        setMsg(resetPwMsg, translateAuthError(err), "error");
      });
    });
  }
  if (resetBackBtn) {
    resetBackBtn.addEventListener("click", exitReset);
  }

  /* ---------- ⑦ 아이디·비번 찾기 힌트 설정 ---------- */
  function fillHint(map) {
    if (!hintQuestion || !hintStatus) return;
    var q = map && map.admin_hint_question != null ? String(map.admin_hint_question).trim() : "";
    var h = map && map.admin_hint_answer_hash != null ? String(map.admin_hint_answer_hash).trim() : "";
    hintQuestion.value = q;
    if (hintAnswer) hintAnswer.value = "";
    hintStatus.textContent = (q && h) ? ("설정됨: " + q) : "아직 설정되지 않았습니다";
    hintStatus.hidden = false;
    hintStatus.classList.toggle("is-set", !!(q && h));
  }

  if (hintForm) {
    hintForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!currentSession) { setMsg(hintMsg, "로그인이 필요합니다.", "error"); return; }
      var q = hintQuestion.value.trim();
      var a = normalizeHintAnswer(hintAnswer.value);
      if (!q) { setMsg(hintMsg, "힌트 질문을 입력해 주세요.", "error"); hintQuestion.focus(); return; }
      if (!a) { setMsg(hintMsg, "힌트 답을 입력해 주세요.", "error"); hintAnswer.focus(); return; }
      if (a.length < 2) { setMsg(hintMsg, "힌트 답은 2자 이상으로 입력해 주세요.", "error"); hintAnswer.focus(); return; }
      setBusy(hintSaveBtn, true);
      setMsg(hintMsg, "저장 중…", "");
      hintAnswerHash(hintAnswer.value).then(function (hash) {
        var now = new Date().toISOString();
        var rows = [
          { key: "admin_hint_question", value: q, updated_at: now },
          { key: "admin_hint_answer_hash", value: hash, updated_at: now }
        ];
        sb.from("site_settings").upsert(rows, { onConflict: "key" }).then(function (res) {
          setBusy(hintSaveBtn, false);
          if (res && res.error) {
            setMsg(hintMsg, "저장 실패: " + translateAuthError(res.error), "error");
            toast("힌트 저장에 실패했습니다.", true);
            return;
          }
          hintAnswer.value = "";
          hintStatus.textContent = "설정됨: " + q;
          hintStatus.classList.toggle("is-set", true);
          setMsg(hintMsg, "힌트를 저장했습니다.", "ok");
          toast("힌트를 저장했습니다.");
        }, function (err) {
          setBusy(hintSaveBtn, false);
          setMsg(hintMsg, "저장 실패: " + translateAuthError(err), "error");
          toast("힌트 저장에 실패했습니다.", true);
        });
      }, function () {
        setBusy(hintSaveBtn, false);
        setMsg(hintMsg, "이 브라우저에서는 힌트를 저장할 수 없어요. 최신 브라우저에서 다시 열어 주세요.", "error");
      });
    });
  }

  /* ---------- site_settings ---------- */
  function loadSettings() {
    sb.from("site_settings").select("key,value").then(function (res) {
      if (res.error) {
        toast("설정을 불러오지 못했습니다. " + translateAuthError(res.error), true);
        return;
      }
      var map = {};
      (res.data || []).forEach(function (r) { if (r && r.key) map[r.key] = r.value; });
      $all("[data-setting]").forEach(function (input) {
        var k = input.getAttribute("data-setting");
        var has = Object.prototype.hasOwnProperty.call(map, k) && map[k] != null;
        var val = has ? String(map[k]) : (Object.prototype.hasOwnProperty.call(SETTING_DEFAULTS, k) ? SETTING_DEFAULTS[k] : null);
        if (val == null) return;
        if (input.tagName === "SELECT") {
          var ok = $all("option", input).some(function (o) { return o.value === val; });
          if (!ok && Object.prototype.hasOwnProperty.call(SETTING_DEFAULTS, k)) val = SETTING_DEFAULTS[k];
        }
        input.value = val;
      });
      fillNotice(map);
      fillFooter(map);
      fillOrderItems(map);
      fillCardDates(map);
      fillNetwork(map);
      fillHint(map);
    }, function (err) {
      toast("설정을 불러오지 못했습니다. " + translateAuthError(err), true);
    });
  }

  /* ---------- 메인 공지 팝업(site_settings) ---------- */
  function normalizeNoticeDate(v) {
    var s = String(v == null ? "" : v).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
  }

  function noticeImageBytes(dataUrl) {
    var s = String(dataUrl || "");
    var idx = s.indexOf(",");
    var b64 = idx >= 0 ? s.slice(idx + 1) : "";
    return Math.round(b64.length * 3 / 4);
  }

  function formatBytes(n) {
    if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + "MB";
    return Math.max(1, Math.round(n / 1024)) + "KB";
  }

  function renderNoticeImageState(label) {
    var has = !!(noticeImageData && noticeImageData.length);
    if (noticeImagePreview) noticeImagePreview.hidden = !has;
    if (noticeImageRemoveBtn) noticeImageRemoveBtn.hidden = !has;
    if (noticeImageThumb) {
      if (has) noticeImageThumb.src = noticeImageData;
      else noticeImageThumb.removeAttribute("src");
    }
    if (noticeImageMeta) {
      noticeImageMeta.textContent = has ? ((label || "등록된 이미지") + " · " + formatBytes(noticeImageBytes(noticeImageData))) : "";
    }
    if (noticeImageHint) noticeImageHint.hidden = has;
  }

  /* 선택한 이미지를 가로 최대 1000px·JPEG로 줄여 data URL로 만든다(별도 Storage 없이 site_settings에 저장) */
  function compressNoticeImage(img) {
    var srcW = img.naturalWidth || img.width || 0;
    var srcH = img.naturalHeight || img.height || 0;
    if (!srcW || !srcH) throw new Error("empty image");
    var maxW = 1000;
    var maxH = 1600;
    var scale = Math.min(1, maxW / srcW, maxH / srcH);
    var w = Math.max(1, Math.round(srcW * scale));
    var h = Math.max(1, Math.round(srcH * scale));
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    var qualities = [0.85, 0.72, 0.6, 0.5];
    var dataUrl = "";
    for (var attempt = 0; attempt < 2; attempt++) {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      for (var i = 0; i < qualities.length; i++) {
        dataUrl = canvas.toDataURL("image/jpeg", qualities[i]);
        if (dataUrl.length <= 550000) return dataUrl;
      }
      w = Math.max(1, Math.round(w * 0.78));
      h = Math.max(1, Math.round(h * 0.78));
    }
    return dataUrl;
  }

  function processNoticeImage(file) {
    if (!file) return;
    if (!/^image\//.test(String(file.type || ""))) {
      setMsg(noticeMsg, "이미지 파일만 선택할 수 있습니다.", "error");
      if (nImageFile) nImageFile.value = "";
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setMsg(noticeMsg, "15MB 이하 이미지를 선택해 주세요.", "error");
      if (nImageFile) nImageFile.value = "";
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () {
      setMsg(noticeMsg, "이미지를 읽지 못했습니다.", "error");
      if (nImageFile) nImageFile.value = "";
    };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () {
        setMsg(noticeMsg, "이미지를 불러오지 못했습니다. 다른 이미지를 선택해 주세요.", "error");
        if (nImageFile) nImageFile.value = "";
      };
      img.onload = function () {
        try {
          noticeImageData = compressNoticeImage(img);
          renderNoticeImageState("새 이미지");
          setMsg(noticeMsg, "이미지를 선택했습니다. '공지 저장'을 누르면 반영됩니다.", "ok");
        } catch (err) {
          setMsg(noticeMsg, "이미지를 처리하지 못했습니다. 다른 이미지를 선택해 주세요.", "error");
        }
        if (nImageFile) nImageFile.value = "";
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function fillNotice(map) {
    if (!noticeForm) return;
    nEnabled.checked = String((map && map.notice_enabled) || "").toLowerCase() === "true";
    nTitle.value = map && map.notice_title != null ? String(map.notice_title) : "";
    nBody.value = map && map.notice_body != null ? String(map.notice_body) : "";
    noticeImageData = map && map.notice_image_url != null ? String(map.notice_image_url).trim() : "";
    if (nStartDate) nStartDate.value = normalizeNoticeDate(map && map.notice_start_date);
    if (nEndDate) nEndDate.value = normalizeNoticeDate(map && map.notice_end_date);
    renderNoticeImageState("등록된 이미지");
  }

  if (noticeForm) {
    if (nImageFile) {
      nImageFile.addEventListener("change", function () {
        var file = nImageFile.files && nImageFile.files[0];
        if (file) processNoticeImage(file);
      });
    }
    if (noticeImageRemoveBtn) {
      noticeImageRemoveBtn.addEventListener("click", function () {
        noticeImageData = "";
        if (nImageFile) nImageFile.value = "";
        renderNoticeImageState();
        setMsg(noticeMsg, "이미지를 삭제했습니다. '공지 저장'을 누르면 반영됩니다.", "ok");
      });
    }
    if (noticePeriodClearBtn) {
      noticePeriodClearBtn.addEventListener("click", function () {
        if (nStartDate) nStartDate.value = "";
        if (nEndDate) nEndDate.value = "";
        setMsg(noticeMsg, "공지 기간을 비웠습니다. '공지 저장'을 누르면 기간 제한이 해제됩니다.", "ok");
      });
    }
    noticeForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!currentSession) { setMsg(noticeMsg, "로그인이 필요합니다.", "error"); return; }
      var enabled = !!nEnabled.checked;
      var title = nTitle.value.trim();
      var body = nBody.value.trim();
      var image = noticeImageData || "";
      var startDate = normalizeNoticeDate(nStartDate && nStartDate.value);
      var endDate = normalizeNoticeDate(nEndDate && nEndDate.value);
      if (enabled && !title && !body && !image) {
        setMsg(noticeMsg, "공지 제목·내용·이미지 중 하나 이상을 입력해 주세요.", "error");
        nTitle.focus();
        return;
      }
      if (startDate && endDate && startDate > endDate) {
        setMsg(noticeMsg, "공지 시작일이 종료일보다 뒤입니다. 기간을 다시 확인해 주세요.", "error");
        if (nEndDate) nEndDate.focus();
        return;
      }
      var now = new Date().toISOString();
      var rows = [
        { key: "notice_enabled", value: enabled ? "true" : "false", updated_at: now },
        { key: "notice_title", value: title, updated_at: now },
        { key: "notice_body", value: body, updated_at: now },
        { key: "notice_image_url", value: image, updated_at: now },
        { key: "notice_start_date", value: startDate, updated_at: now },
        { key: "notice_end_date", value: endDate, updated_at: now }
      ];
      setBusy(noticeSaveBtn, true);
      setMsg(noticeMsg, "저장 중…", "");
      sb.from("site_settings").upsert(rows, { onConflict: "key" }).then(function (res) {
        setBusy(noticeSaveBtn, false);
        if (res.error) {
          setMsg(noticeMsg, "저장 실패: " + translateAuthError(res.error), "error");
          toast("공지 저장에 실패했습니다.", true);
          return;
        }
        renderNoticeImageState("등록된 이미지");
        setMsg(noticeMsg, "저장했습니다.", "ok");
        toast(enabled && (title || body || image) ? "공지 팝업이 홈페이지에 표시됩니다." : "공지 저장을 완료했습니다. (팝업 꺼짐)");
      }, function (err) {
        setBusy(noticeSaveBtn, false);
        setMsg(noticeMsg, "저장 실패: " + translateAuthError(err), "error");
        toast("공지 저장에 실패했습니다.", true);
      });
    });
    if (noticeFixBtn) {
      noticeFixBtn.addEventListener("click", function () {
        fixSpellingIn(noticeForm, noticeForm);
      });
    }
  }

  /* ---------- 구매 메뉴·물품·금액 관리(site_settings.order_items_json · order_enabled · feature_enabled · feature_items_json) ---------- */
  function normalizeOrderItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    var name = String(raw.name == null ? "" : raw.name).trim();
    if (!name) return null;
    var price = parseInt(raw.price, 10);
    if (isNaN(price) || price < 0) price = 0;
    var unit = String(raw.unit == null ? "" : raw.unit).trim();
    var maxQty = parseInt(raw.max_qty, 10);
    if (isNaN(maxQty) || maxQty < 1) maxQty = 99;
    if (maxQty > 999) maxQty = 999;
    var v = raw.visible;
    var visible = !(v === false || v === "false" || v === 0 || v === "0" || v === "off" || v === "N");
    return { name: name, price: price, unit: unit, max_qty: maxQty, visible: visible };
  }

  function cloneDefaultOrderItems() {
    return ORDER_DEFAULT_ITEMS.map(function (it) {
      return { name: it.name, price: it.price, unit: it.unit, max_qty: it.max_qty, visible: it.visible };
    });
  }

  function fillOrderItems(map) {
    if (oEnabled) {
      var off = map && String(map.order_enabled == null ? "" : map.order_enabled).trim().toLowerCase() === "false";
      oEnabled.checked = !off;
    }
    if (fEnabled) {
      fEnabled.checked = !!(map && String(map.feature_enabled == null ? "" : map.feature_enabled).trim().toLowerCase() === "true");
    }
    var list = null;
    if (map && map.order_items_json != null && String(map.order_items_json).trim() !== "") {
      try {
        var parsed = JSON.parse(String(map.order_items_json));
        if (Array.isArray(parsed)) {
          var norm = parsed.map(normalizeOrderItem).filter(function (x) { return !!x; });
          if (norm.length) list = norm;
        }
      } catch (err) { list = null; }
    }
    orderItems = list || cloneDefaultOrderItems();

    var feats = [];
    if (map && map.feature_items_json != null && String(map.feature_items_json).trim() !== "") {
      try {
        var fParsed = JSON.parse(String(map.feature_items_json));
        if (Array.isArray(fParsed)) feats = fParsed.map(normalizeOrderItem).filter(function (x) { return !!x; });
      } catch (err2) { feats = []; }
    }
    featureItems = feats;
    renderOrderItems();
    renderFeatureItems();
  }

  function renderOrderItems() {
    renderItemList(orderItemsList, orderItemsEmpty, orderItems, "main");
  }

  function renderFeatureItems() {
    renderItemList(featureItemsList, featureItemsEmpty, featureItems, "feature");
  }

  function renderItemList(listEl, emptyEl, arr, kind) {
    if (!listEl) return;
    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    if (emptyEl) emptyEl.hidden = arr.length > 0;
    arr.forEach(function (it, idx) { listEl.appendChild(buildOrderItem(it, idx, kind)); });
  }

  function buildOrderItem(it, idx, kind) {
    var isFeature = kind === "feature";
    var itemLabel = isFeature ? "기능 품목 " : "물품 ";
    var listEl = isFeature ? featureItemsList : orderItemsList;
    var msgEl = isFeature ? featureItemsMsg : orderItemsMsg;
    var item = document.createElement("article");
    item.className = "card-item";
    item.setAttribute(isFeature ? "data-feature-item" : "data-order-item", "1");

    var head = el("div", "card-item-head");
    head.appendChild(el("span", "card-id", itemLabel + (idx + 1)));

    var sw = el("label", "switch");
    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.setAttribute("data-field", "visible");
    cb.checked = !!it.visible;
    sw.appendChild(cb);
    sw.appendChild(el("span", "", "노출"));
    head.appendChild(sw);
    item.appendChild(head);

    var row1 = el("div", "grid-2");
    var nameInput = makeInput("input", "name", it.name, isFeature ? "예: 추가 기능" : "예: 카드단말기");
    row1.appendChild(fieldWrap("품목명", nameInput));

    var priceInput = makeInput("input", "price", it.price == null ? 0 : it.price, "예: 37600");
    priceInput.type = "number";
    priceInput.setAttribute("inputmode", "numeric");
    priceInput.setAttribute("min", "0");
    priceInput.setAttribute("step", "1000");
    var priceWrap = fieldWrap("단가 (원)", priceInput);
    priceWrap.appendChild(el("p", "field-hint", "0원이면 홈페이지에 ‘별도 협의’로 표시"));
    row1.appendChild(priceWrap);
    item.appendChild(row1);

    var row2 = el("div", "grid-2");
    var unitInput = makeInput("input", "unit", it.unit, "예: 1대 / 1벌");
    row2.appendChild(fieldWrap("단위 · 짧은 설명", unitInput));

    var maxInput = makeInput("input", "max_qty", it.max_qty == null ? 99 : it.max_qty, "99");
    maxInput.type = "number";
    maxInput.setAttribute("inputmode", "numeric");
    maxInput.setAttribute("min", "1");
    maxInput.setAttribute("step", "1");
    var maxWrap = fieldWrap("최대 선택 수량", maxInput);
    maxWrap.appendChild(el("p", "field-hint", "기본 99 · 1이면 수량 고정"));
    row2.appendChild(maxWrap);
    item.appendChild(row2);

    var actions = el("div", "card-actions");
    var delBtn = el("button", "abtn abtn-danger", "삭제");
    delBtn.type = "button";
    delBtn.setAttribute("data-field", "delete");
    actions.appendChild(delBtn);
    item.appendChild(actions);

    delBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      if (!window.confirm(itemLabel + (idx + 1) + "을(를) 삭제할까요?\n[저장]을 눌러야 홈페이지에 반영됩니다.")) return;
      var cur = readItemList(listEl, isFeature ? "feature" : "main", false).items;
      cur.splice(idx, 1);
      if (isFeature) { featureItems = cur; renderFeatureItems(); }
      else { orderItems = cur; renderOrderItems(); }
      setMsg(msgEl, "삭제했습니다. [저장하기]를 눌러 반영해 주세요.", "");
    });

    return item;
  }

  function readItemList(listEl, kind, validate) {
    var isFeature = kind === "feature";
    var attr = isFeature ? "data-feature-item" : "data-order-item";
    var itemLabel = isFeature ? "기능 품목 " : "물품 ";
    var out = [];
    var err = "";
    if (!listEl) return { items: out, error: err };
    $all("[" + attr + "]", listEl).forEach(function (itemEl, idx) {
      var nameEl = readField(itemEl, "name");
      var priceEl = readField(itemEl, "price");
      var unitEl = readField(itemEl, "unit");
      var maxEl = readField(itemEl, "max_qty");
      var visEl = readField(itemEl, "visible");
      var name = nameEl ? nameEl.value.trim() : "";
      if (validate && !name && !err) {
        err = itemLabel + (idx + 1) + "의 품목명을 입력해 주세요.";
        if (nameEl) nameEl.focus();
      }
      var price = parseInt(priceEl ? priceEl.value : "0", 10);
      if (isNaN(price) || price < 0) price = 0;
      var maxQty = parseInt(maxEl ? maxEl.value : "99", 10);
      if (isNaN(maxQty) || maxQty < 1) maxQty = 99;
      if (maxQty > 999) maxQty = 999;
      out.push({
        name: name,
        price: price,
        unit: unitEl ? unitEl.value.trim() : "",
        max_qty: maxQty,
        visible: !!(visEl && visEl.checked)
      });
    });
    return { items: out, error: err };
  }

  function readOrderItems(validate) {
    return readItemList(orderItemsList, "main", validate);
  }

  function readFeatureItems(validate) {
    return readItemList(featureItemsList, "feature", validate);
  }

  function addOrderItemOf(kind) {
    if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
    var isFeature = kind === "feature";
    var listEl = isFeature ? featureItemsList : orderItemsList;
    var msgEl = isFeature ? featureItemsMsg : orderItemsMsg;
    var cur = isFeature ? readFeatureItems(false).items : readOrderItems(false).items;
    cur.push(isFeature
      ? { name: "새 기능 품목", price: 0, unit: "별도 협의", max_qty: 99, visible: true }
      : { name: "새 물품", price: 0, unit: "별도 협의", max_qty: 99, visible: true });
    if (isFeature) { featureItems = cur; renderFeatureItems(); }
    else { orderItems = cur; renderOrderItems(); }
    var items = $all(isFeature ? "[data-feature-item]" : "[data-order-item]", listEl);
    var last = items[items.length - 1];
    if (last) {
      var nameEl = readField(last, "name");
      if (nameEl) { nameEl.focus(); nameEl.select(); }
      if (last.scrollIntoView) last.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setMsg(msgEl, (isFeature ? "새 기능 품목" : "새 물품") + "을 추가했습니다. 내용을 입력하고 [저장하기]를 눌러 주세요.", "");
  }

  if (addOrderItemBtn) addOrderItemBtn.addEventListener("click", function () { addOrderItemOf("main"); });
  if (addFeatureItemBtn) addFeatureItemBtn.addEventListener("click", function () { addOrderItemOf("feature"); });

  function saveOrderItems() {
    if (!currentSession) { setMsg(orderItemsMsg, "로그인이 필요합니다.", "error"); setMsg(featureItemsMsg, "로그인이 필요합니다.", "error"); return; }
    var res = readOrderItems(true);
    if (res.error) {
      setMsg(orderItemsMsg, res.error, "error");
      toast(res.error, true);
      return;
    }
    var fRes = readFeatureItems(true);
    if (fRes.error) {
      setMsg(featureItemsMsg, fRes.error, "error");
      toast(fRes.error, true);
      return;
    }
    var items = res.items;
    var feats = fRes.items;
    var now = new Date().toISOString();
    var rows = [
      { key: "order_items_json", value: JSON.stringify(items), updated_at: now },
      { key: "order_enabled", value: (oEnabled && oEnabled.checked) ? "true" : "false", updated_at: now },
      { key: "feature_enabled", value: (fEnabled && fEnabled.checked) ? "true" : "false", updated_at: now },
      { key: "feature_items_json", value: JSON.stringify(feats), updated_at: now }
    ];
    setBusy(orderItemsSaveBtn, true);
    setBusy(orderItemsSaveBtnTop, true);
    setBusy(featureItemsSaveBtn, true);
    setBusy(featureItemsSaveBtnTop, true);
    setMsg(orderItemsMsg, "저장 중…", "");
    setMsg(featureItemsMsg, "저장 중…", "");
    sb.from("site_settings").upsert(rows, { onConflict: "key" }).then(function (r) {
      setBusy(orderItemsSaveBtn, false);
      setBusy(orderItemsSaveBtnTop, false);
      setBusy(featureItemsSaveBtn, false);
      setBusy(featureItemsSaveBtnTop, false);
      if (r.error) {
        setMsg(orderItemsMsg, "저장 실패: " + translateAuthError(r.error), "error");
        setMsg(featureItemsMsg, "저장 실패: " + translateAuthError(r.error), "error");
        toast("구매 물품 저장에 실패했습니다.", true);
        return;
      }
      orderItems = items;
      featureItems = feats;
      renderOrderItems();
      renderFeatureItems();
      setMsg(orderItemsMsg, "저장 완료! 홈페이지에 바로 반영됐습니다.", "ok");
      setMsg(featureItemsMsg, "저장 완료! 홈페이지에 바로 반영됐습니다.", "ok");
      toast("저장 완료! 홈페이지에 바로 반영됐습니다.");
    }, function (err) {
      setBusy(orderItemsSaveBtn, false);
      setBusy(orderItemsSaveBtnTop, false);
      setBusy(featureItemsSaveBtn, false);
      setBusy(featureItemsSaveBtnTop, false);
      setMsg(orderItemsMsg, "저장 실패: " + translateAuthError(err), "error");
      setMsg(featureItemsMsg, "저장 실패: " + translateAuthError(err), "error");
      toast("구매 물품 저장에 실패했습니다.", true);
    });
  }

  if (orderItemsSaveBtn) orderItemsSaveBtn.addEventListener("click", saveOrderItems);
  if (orderItemsSaveBtnTop) orderItemsSaveBtnTop.addEventListener("click", saveOrderItems);
  if (featureItemsSaveBtn) featureItemsSaveBtn.addEventListener("click", saveOrderItems);
  if (featureItemsSaveBtnTop) featureItemsSaveBtnTop.addEventListener("click", saveOrderItems);

  if (orderItemsFixBtn) {
    orderItemsFixBtn.addEventListener("click", function () {
      if (orderItemsList) fixSpellingIn(orderItemsList, orderItemsList);
    });
  }
  if (featureItemsFixBtn) {
    featureItemsFixBtn.addEventListener("click", function () {
      if (featureItemsList) fixSpellingIn(featureItemsList, featureItemsList);
    });
  }

  /* ---------- 홈페이지 하단 정보(site_settings) ---------- */
  /* 부서·담당자 연락처 (footer_depts_json · 기본 [] · 등록된 항목만 홈페이지에 노출) */
  function normalizeFooterDept(raw) {
    if (!raw || typeof raw !== "object") return null;
    var dept = String(raw.dept == null ? "" : raw.dept).trim();
    var name = String(raw.name == null ? "" : raw.name).trim();
    var tel = String(raw.tel == null ? "" : raw.tel).trim();
    if (!dept && !name && !tel) return null;
    return { dept: dept, name: name, tel: tel };
  }

  function parseFooterDepts(raw) {
    if (raw == null) return [];
    var parsed = raw;
    if (typeof raw === "string") {
      if (raw.trim() === "") return [];
      try { parsed = JSON.parse(raw); } catch (err) { return []; }
    }
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeFooterDept).filter(function (x) { return !!x; });
  }

  function readFooterDepts() {
    if (!footerDeptsList) return [];
    return $all("[data-footer-dept]", footerDeptsList).map(function (itemEl) {
      var deptEl = readField(itemEl, "dept");
      var nameEl = readField(itemEl, "name");
      var telEl = readField(itemEl, "tel");
      return {
        dept: deptEl ? deptEl.value.trim() : "",
        name: nameEl ? nameEl.value.trim() : "",
        tel: telEl ? telEl.value.trim() : ""
      };
    });
  }

  function renderFooterDepts() {
    if (!footerDeptsList) return;
    while (footerDeptsList.firstChild) footerDeptsList.removeChild(footerDeptsList.firstChild);
    if (footerDeptsEmpty) footerDeptsEmpty.hidden = footerDepts.length > 0;
    footerDepts.forEach(function (d, idx) {
      footerDeptsList.appendChild(buildFooterDept(d, idx));
    });
  }

  function buildFooterDept(dept, idx) {
    var item = el("article", "card-item dept-item");
    item.setAttribute("data-footer-dept", "1");
    var row = el("div", "dept-item-row");

    var deptInput = makeInput("input", "dept", dept.dept, "예: 본사 / 개발실 / CS부서");
    row.appendChild(fieldWrap("부서명", deptInput));

    var nameInput = makeInput("input", "name", dept.name, "예: 김OO");
    row.appendChild(fieldWrap("이름", nameInput));

    var telInput = makeInput("input", "tel", dept.tel, "예: 1688-1825 / 010-0000-0000");
    telInput.type = "tel";
    telInput.setAttribute("inputmode", "tel");
    row.appendChild(fieldWrap("연락처", telInput));

    var delWrap = el("div", "dept-del-wrap");
    var delBtn = el("button", "abtn abtn-danger dept-del-btn", "삭제");
    delBtn.type = "button";
    delBtn.setAttribute("data-field", "delete");
    delWrap.appendChild(delBtn);
    row.appendChild(delWrap);

    item.appendChild(row);

    delBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      var label = "부서 " + (idx + 1) + (dept.dept ? " (" + dept.dept + ")" : "");
      if (!window.confirm(label + "를 삭제할까요?\n[하단 정보 저장]을 눌러야 홈페이지에 반영됩니다.")) return;
      var cur = readFooterDepts();
      cur.splice(idx, 1);
      footerDepts = cur;
      renderFooterDepts();
      setMsg(footerMsg, "삭제했습니다. [하단 정보 저장]을 눌러 반영해 주세요.", "");
    });

    return item;
  }

  if (addFooterDeptBtn) {
    addFooterDeptBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      var cur = readFooterDepts();
      cur.push({ dept: "", name: "", tel: "" });
      footerDepts = cur;
      renderFooterDepts();
      var rows = $all("[data-footer-dept]", footerDeptsList);
      var last = rows[rows.length - 1];
      if (last) {
        var deptEl = readField(last, "dept");
        if (deptEl) {
          deptEl.focus();
          if (last.scrollIntoView) last.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
      setMsg(footerMsg, "부서를 추가했습니다. 내용을 입력하고 [하단 정보 저장]을 눌러 주세요.", "");
    });
  }

  function fillFooter(map) {
    FOOTER_FIELDS.forEach(function (f) {
      var input = $(f.sel);
      if (!input) return;
      var has = map && Object.prototype.hasOwnProperty.call(map, f.key) && map[f.key] != null && String(map[f.key]).trim() !== "";
      input.value = has ? String(map[f.key]) : f.def;
    });
    footerDepts = parseFooterDepts(map && map.footer_depts_json);
    renderFooterDepts();
  }

  footerForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!currentSession) { setMsg(footerMsg, "로그인이 필요합니다.", "error"); return; }
    var now = new Date().toISOString();
    var rows = FOOTER_FIELDS.map(function (f) {
      var input = $(f.sel);
      return { key: f.key, value: input ? input.value.trim() : "", updated_at: now };
    });
    var depts = readFooterDepts().filter(function (d) { return d.dept || d.name || d.tel; });
    rows.push({ key: "footer_depts_json", value: JSON.stringify(depts), updated_at: now });
    setBusy(footerSaveBtn, true);
    setMsg(footerMsg, "저장 중…", "");
    sb.from("site_settings").upsert(rows, { onConflict: "key" }).then(function (res) {
      setBusy(footerSaveBtn, false);
      if (res.error) {
        setMsg(footerMsg, "저장 실패: " + translateAuthError(res.error), "error");
        toast("저장에 실패했습니다.", true);
        return;
      }
      footerDepts = depts;
      renderFooterDepts();
      setMsg(footerMsg, "저장했습니다.", "ok");
      toast("저장했습니다.");
    }, function (err) {
      setBusy(footerSaveBtn, false);
      setMsg(footerMsg, "저장 실패: " + translateAuthError(err), "error");
      toast("저장에 실패했습니다.", true);
    });
  });

  /* ---------- 전국 네트워크 · 파트너 띠 (network_* · partners_json) ---------- */
  function parseJsonArraySetting(raw) {
    if (raw == null) return [];
    var parsed = raw;
    if (typeof raw === "string") {
      if (raw.trim() === "") return [];
      try { parsed = JSON.parse(raw); } catch (err) { return []; }
    }
    return Array.isArray(parsed) ? parsed : [];
  }

  function normalizeNetworkStat(raw) {
    if (!raw || typeof raw !== "object") return null;
    var value = String(raw.value == null ? "" : raw.value).trim();
    var label = String(raw.label == null ? "" : raw.label).trim();
    if (!value && !label) return null;
    return { value: value, label: label };
  }

  function normalizeNetworkRegion(raw) {
    if (!raw || typeof raw !== "object") return null;
    var name = String(raw.name == null ? "" : raw.name).trim();
    var count = String(raw.count == null ? "" : raw.count).trim();
    if (!name && !count) return null;
    return { name: name, count: count };
  }

  function normalizeNetworkCity(raw) {
    if (raw && typeof raw === "object") raw = raw.name;
    return String(raw == null ? "" : raw).trim();
  }

  function fillNetwork(map) {
    networkStats = parseJsonArraySetting(map && map.network_stats_json)
      .map(normalizeNetworkStat).filter(function (x) { return !!x; });
    networkRegions = parseJsonArraySetting(map && map.network_regions_json)
      .map(normalizeNetworkRegion).filter(function (x) { return !!x; });
    networkCities = parseJsonArraySetting(map && map.network_cities_json)
      .map(normalizeNetworkCity).filter(Boolean);
    if (sPartners) {
      sPartners.value = parseJsonArraySetting(map && map.partners_json)
        .map(normalizeNetworkCity).filter(Boolean).join("\n");
    }
    renderNetworkStats();
    renderNetworkRegions();
    renderNetworkCities();
  }

  function renderNetworkStats() {
    if (!networkStatsList) return;
    while (networkStatsList.firstChild) networkStatsList.removeChild(networkStatsList.firstChild);
    if (networkStatsEmpty) networkStatsEmpty.hidden = networkStats.length > 0;
    networkStats.forEach(function (s, idx) { networkStatsList.appendChild(buildNetworkStat(s, idx)); });
  }

  function buildNetworkStat(stat, idx) {
    var item = el("article", "card-item network-item");
    item.setAttribute("data-network-stat", "1");
    var head = el("div", "card-item-head");
    head.appendChild(el("span", "card-id", "숫자 배지 " + (idx + 1)));
    item.appendChild(head);

    var row = el("div", "network-row");
    row.appendChild(fieldWrap("값", makeInput("input", "value", stat.value, "예: 400+")));
    row.appendChild(fieldWrap("설명", makeInput("input", "label", stat.label, "예: 배송 대리점")));
    var delWrap = el("div", "network-del-wrap");
    var delBtn = el("button", "abtn abtn-danger network-del-btn", "삭제");
    delBtn.type = "button";
    delBtn.setAttribute("data-field", "delete");
    delWrap.appendChild(delBtn);
    row.appendChild(delWrap);
    item.appendChild(row);

    delBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      if (!window.confirm("숫자 배지 " + (idx + 1) + "을(를) 삭제할까요?\n[저장]을 눌러야 홈페이지에 반영됩니다.")) return;
      var cur = readNetworkStats();
      cur.splice(idx, 1);
      networkStats = cur;
      renderNetworkStats();
      setMsg(networkMsg, "삭제했습니다. [저장]을 눌러 반영해 주세요.", "");
    });
    return item;
  }

  function readNetworkStats() {
    if (!networkStatsList) return [];
    return $all("[data-network-stat]", networkStatsList).map(function (itemEl) {
      var v = readField(itemEl, "value");
      var l = readField(itemEl, "label");
      return { value: v ? v.value.trim() : "", label: l ? l.value.trim() : "" };
    });
  }

  function renderNetworkRegions() {
    if (!networkRegionsList) return;
    while (networkRegionsList.firstChild) networkRegionsList.removeChild(networkRegionsList.firstChild);
    if (networkRegionsEmpty) networkRegionsEmpty.hidden = networkRegions.length > 0;
    networkRegions.forEach(function (r, idx) { networkRegionsList.appendChild(buildNetworkRegion(r, idx)); });
  }

  function buildNetworkRegion(region, idx) {
    var item = el("article", "card-item network-item");
    item.setAttribute("data-network-region", "1");
    var head = el("div", "card-item-head");
    head.appendChild(el("span", "card-id", "지역 " + (idx + 1)));
    item.appendChild(head);

    var row = el("div", "network-row");
    row.appendChild(fieldWrap("지역명", makeInput("input", "name", region.name, "예: 경기")));
    row.appendChild(fieldWrap("수치", makeInput("input", "count", region.count, "예: 1,900+")));
    var delWrap = el("div", "network-del-wrap");
    var delBtn = el("button", "abtn abtn-danger network-del-btn", "삭제");
    delBtn.type = "button";
    delBtn.setAttribute("data-field", "delete");
    delWrap.appendChild(delBtn);
    row.appendChild(delWrap);
    item.appendChild(row);

    delBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      if (!window.confirm("지역 " + (idx + 1) + "을(를) 삭제할까요?\n[저장]을 눌러야 홈페이지에 반영됩니다.")) return;
      var cur = readNetworkRegions();
      cur.splice(idx, 1);
      networkRegions = cur;
      renderNetworkRegions();
      setMsg(networkMsg, "삭제했습니다. [저장]을 눌러 반영해 주세요.", "");
    });
    return item;
  }

  function readNetworkRegions() {
    if (!networkRegionsList) return [];
    return $all("[data-network-region]", networkRegionsList).map(function (itemEl) {
      var n = readField(itemEl, "name");
      var c = readField(itemEl, "count");
      return { name: n ? n.value.trim() : "", count: c ? c.value.trim() : "" };
    });
  }

  function renderNetworkCities() {
    if (!networkCitiesList) return;
    while (networkCitiesList.firstChild) networkCitiesList.removeChild(networkCitiesList.firstChild);
    if (networkCitiesEmpty) networkCitiesEmpty.hidden = networkCities.length > 0;
    networkCities.forEach(function (c, idx) {
      var chip = el("div", "city-chip");
      chip.setAttribute("data-network-city", "1");
      var input = document.createElement("input");
      input.type = "text";
      input.setAttribute("data-field", "name");
      input.setAttribute("spellcheck", "false");
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("autocorrect", "off");
      input.setAttribute("aria-label", "도시 " + (idx + 1) + " 이름");
      input.placeholder = "예: 서울";
      input.value = c;
      var delBtn = el("button", "city-chip-del", "×");
      delBtn.type = "button";
      delBtn.setAttribute("aria-label", "도시 " + (idx + 1) + " 삭제");
      delBtn.addEventListener("click", function () {
        if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
        var cur = readNetworkCities();
        cur.splice(idx, 1);
        networkCities = cur;
        renderNetworkCities();
        setMsg(networkMsg, "삭제했습니다. [저장]을 눌러 반영해 주세요.", "");
      });
      chip.appendChild(input);
      chip.appendChild(delBtn);
      networkCitiesList.appendChild(chip);
    });
  }

  function readNetworkCities() {
    if (!networkCitiesList) return [];
    return $all("[data-network-city]", networkCitiesList).map(function (chip) {
      var input = readField(chip, "name");
      return input ? input.value.trim() : "";
    });
  }

  if (addNetworkStatBtn) {
    addNetworkStatBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      var cur = readNetworkStats();
      cur.push({ value: "", label: "" });
      networkStats = cur;
      renderNetworkStats();
      var rows = $all("[data-network-stat]", networkStatsList);
      var last = rows[rows.length - 1];
      if (last) {
        var v = readField(last, "value");
        if (v) v.focus();
        if (last.scrollIntoView) last.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setMsg(networkMsg, "숫자 배지를 추가했습니다. 내용을 입력하고 [저장]을 눌러 주세요.", "");
    });
  }

  if (addNetworkRegionBtn) {
    addNetworkRegionBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      var cur = readNetworkRegions();
      cur.push({ name: "", count: "" });
      networkRegions = cur;
      renderNetworkRegions();
      var rows = $all("[data-network-region]", networkRegionsList);
      var last = rows[rows.length - 1];
      if (last) {
        var n = readField(last, "name");
        if (n) n.focus();
        if (last.scrollIntoView) last.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setMsg(networkMsg, "지역을 추가했습니다. 내용을 입력하고 [저장]을 눌러 주세요.", "");
    });
  }

  if (addNetworkCityBtn) {
    addNetworkCityBtn.addEventListener("click", function () {
      if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
      var cur = readNetworkCities();
      cur.push("");
      networkCities = cur;
      renderNetworkCities();
      var inputs = $all("[data-network-city] input[data-field='name']", networkCitiesList);
      var last = inputs[inputs.length - 1];
      if (last) {
        last.focus();
        if (last.scrollIntoView) last.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
      setMsg(networkMsg, "도시를 추가했습니다. 이름을 입력하고 [저장]을 눌러 주세요.", "");
    });
  }

  if (networkForm) {
    networkForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!currentSession) { setMsg(networkMsg, "로그인이 필요합니다.", "error"); return; }
      var now = new Date().toISOString();
      var rows = $all("[data-setting]", networkForm).map(function (input) {
        return { key: input.getAttribute("data-setting"), value: input.value.trim(), updated_at: now };
      });
      var stats = readNetworkStats().filter(function (s) { return s.value || s.label; });
      var regions = readNetworkRegions().filter(function (r) { return r.name || r.count; });
      var cities = readNetworkCities().filter(Boolean);
      var partners = (sPartners ? sPartners.value : "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      rows.push({ key: "network_stats_json", value: JSON.stringify(stats), updated_at: now });
      rows.push({ key: "network_regions_json", value: JSON.stringify(regions), updated_at: now });
      rows.push({ key: "network_cities_json", value: JSON.stringify(cities), updated_at: now });
      rows.push({ key: "partners_json", value: JSON.stringify(partners), updated_at: now });
      setBusy(networkSaveBtn, true);
      setMsg(networkMsg, "저장 중…", "");
      sb.from("site_settings").upsert(rows, { onConflict: "key" }).then(function (res) {
        setBusy(networkSaveBtn, false);
        if (res.error) {
          setMsg(networkMsg, "저장 실패: " + translateAuthError(res.error), "error");
          toast("전국 네트워크 저장에 실패했습니다.", true);
          return;
        }
        networkStats = stats;
        networkRegions = regions;
        networkCities = cities;
        renderNetworkStats();
        renderNetworkRegions();
        renderNetworkCities();
        if (sPartners) sPartners.value = partners.join("\n");
        setMsg(networkMsg, "저장했습니다.", "ok");
        toast("전국 네트워크·파트너 설정을 저장했습니다.");
      }, function (err) {
        setBusy(networkSaveBtn, false);
        setMsg(networkMsg, "저장 실패: " + translateAuthError(err), "error");
        toast("전국 네트워크 저장에 실패했습니다.", true);
      });
    });
    if (networkFixBtn) {
      networkFixBtn.addEventListener("click", function () {
        fixSpellingIn(networkForm, networkForm);
      });
    }
  }

  /* ---------- 각 설정 섹션 폼 저장(자기 섹션의 [data-setting]만 upsert) ---------- */
  settingsForms.forEach(function (form) {
    var msgNode = $("[data-form-msg]", form);
    var saveBtn = $("button[type=submit]", form);
    var fixBtn = $("[data-fix-btn]", form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!currentSession) { setMsg(msgNode, "로그인이 필요합니다.", "error"); return; }
      var now = new Date().toISOString();
      var rows = $all("[data-setting]", form).map(function (input) {
        return { key: input.getAttribute("data-setting"), value: input.value.trim(), updated_at: now };
      });
      if (!rows.length) return;
      setBusy(saveBtn, true);
      setMsg(msgNode, "저장 중…", "");
      sb.from("site_settings").upsert(rows, { onConflict: "key" }).then(function (res) {
        setBusy(saveBtn, false);
        if (res.error) {
          setMsg(msgNode, "저장 실패: " + translateAuthError(res.error), "error");
          toast("저장에 실패했습니다.", true);
          return;
        }
        setMsg(msgNode, "저장했습니다.", "ok");
        toast("홈페이지 문구·연락처를 저장했습니다.");
      }, function (err) {
        setBusy(saveBtn, false);
        setMsg(msgNode, "저장 실패: " + translateAuthError(err), "error");
        toast("저장에 실패했습니다.", true);
      });
    });

    if (fixBtn) {
      fixBtn.addEventListener("click", function () {
        fixSpellingIn(form, form);
      });
    }
  });

  /* ---------- trust_cards ---------- */
  var cards = [];
  var cardDates = {};

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function dotDateFromIso(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(d);
      var y = "", m = "", day = "";
      parts.forEach(function (p) {
        if (p.type === "year") y = p.value;
        else if (p.type === "month") m = p.value;
        else if (p.type === "day") day = p.value;
      });
      if (y && m && day) return y + "." + m + "." + day;
    } catch (err) { /* 아래 로컬 날짜 계산으로 대체 */ }
    return d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." + pad2(d.getDate());
  }

  function normalizeCardDate(value) {
    var s = String(value == null ? "" : value).trim();
    if (!s) return "";
    var digits = s.replace(/[^0-9]/g, "");
    if (digits.length === 8) return digits.slice(0, 4) + "." + digits.slice(4, 6) + "." + digits.slice(6, 8);
    return null;
  }

  function parseCardDates(raw) {
    if (raw == null || String(raw).trim() === "") return {};
    try {
      var obj = JSON.parse(String(raw));
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
      var out = {};
      Object.keys(obj).forEach(function (k) {
        var v = normalizeCardDate(obj[k]);
        if (v) out[String(k)] = v;
      });
      return out;
    } catch (err) {
      return {};
    }
  }

  function cardDateOf(c) {
    if (!c) return "";
    if (c.id != null && cardDates[String(c.id)]) return cardDates[String(c.id)];
    if (c.sort_order != null && cardDates[String(c.sort_order)]) return cardDates[String(c.sort_order)];
    return dotDateFromIso(c.updated_at);
  }

  function fillCardDates(map) {
    cardDates = parseCardDates(map && map.card_dates_json);
    $all("#cardsList .card-item").forEach(function (item) {
      var id = item.getAttribute("data-id");
      var input = item.querySelector('[data-field="card_date"]');
      if (!id || !input) return;
      var c = null;
      for (var i = 0; i < cards.length; i++) {
        if (String(cards[i].id) === String(id)) { c = cards[i]; break; }
      }
      if (c) input.value = cardDateOf(c);
    });
  }

  function formatDate(iso) {
    if (!iso) return "-";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function fieldWrap(labelText, control) {
    var wrap = el("div", "field");
    var id = "cf-" + Math.random().toString(36).slice(2, 9);
    control.id = id;
    var lab = el("label", "", labelText);
    lab.setAttribute("for", id);
    wrap.appendChild(lab);
    wrap.appendChild(control);
    return wrap;
  }

  function makeInput(tag, fieldName, value, placeholder) {
    var input = document.createElement(tag);
    input.setAttribute("data-field", fieldName);
    input.setAttribute("spellcheck", "false");
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    if (tag === "textarea") input.rows = 3;
    input.value = value == null ? "" : value;
    if (placeholder) input.placeholder = placeholder;
    return input;
  }

  function readField(item, name) {
    return item.querySelector('[data-field="' + name + '"]');
  }

  function renderCards() {
    while (cardsList.firstChild) cardsList.removeChild(cardsList.firstChild);
    if (cardsEmpty) cardsEmpty.hidden = cards.length > 0;
    cards.forEach(function (c, idx) { cardsList.appendChild(buildCard(c, idx)); });
  }

  function buildCard(c, idx) {
    var item = el("article", "card-item");
    item.setAttribute("data-id", String(c.id));

    var head = el("div", "card-item-head");
    head.appendChild(el("span", "card-id", "카드 " + (idx + 1)));

    var sw = el("label", "switch");
    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.setAttribute("data-field", "is_visible");
    cb.checked = !!c.is_visible;
    sw.appendChild(cb);
    sw.appendChild(el("span", "", "노출"));
    head.appendChild(sw);
    item.appendChild(head);

    var row1 = el("div", "grid-2");
    row1.appendChild(fieldWrap("배지", makeInput("input", "badge", c.badge, "예: 국토교통부 인증")));
    row1.appendChild(fieldWrap("버튼 문구", makeInput("input", "cta_label", c.cta_label, "예: 도입 상담하기")));
    item.appendChild(row1);

    item.appendChild(fieldWrap("제목", makeInput("input", "title", c.title, "카드 제목")));
    item.appendChild(fieldWrap("설명", makeInput("textarea", "description", c.description, "설명")));

    var row2 = el("div", "grid-2");
    var dateInput = makeInput("input", "card_date", cardDateOf(c), "예: 2026.12.21");
    dateInput.setAttribute("inputmode", "numeric");
    dateInput.setAttribute("maxlength", "10");
    var dateWrap = fieldWrap("발행일자 (YYYY.MM.DD)", dateInput);
    dateWrap.appendChild(el("p", "field-hint", "카드 상단에 표시됩니다. 비우고 저장하면 최근 수정일이 표시됩니다."));
    row2.appendChild(dateWrap);

    var sort = makeInput("input", "sort_order", c.sort_order == null ? 0 : c.sort_order, "");
    sort.type = "number";
    sort.step = "1";
    sort.inputMode = "numeric";
    row2.appendChild(fieldWrap("정렬 순서", sort));
    item.appendChild(row2);

    item.appendChild(el("p", "field-hint card-updated-hint", "최근 수정: " + formatDate(c.updated_at)));

    var actions = el("div", "card-actions");
    var saveBtn = el("button", "abtn abtn-gold", "저장");
    saveBtn.type = "button";
    var delBtn = el("button", "abtn abtn-danger", "카드 삭제");
    delBtn.type = "button";
    var msg = el("span", "card-msg");
    msg.setAttribute("role", "status");
    actions.appendChild(saveBtn);
    actions.appendChild(delBtn);
    actions.appendChild(msg);
    item.appendChild(actions);

    saveBtn.addEventListener("click", function () { saveCard(item, c, saveBtn, msg); });
    delBtn.addEventListener("click", function () { deleteCard(item, c, delBtn); });

    return item;
  }

  function loadCards() {
    sb.from("trust_cards").select("*").order("sort_order", { ascending: true }).order("id", { ascending: true })
      .then(function (res) {
        if (res.error) {
          toast("카드를 불러오지 못했습니다.", true);
          return;
        }
        cards = res.data || [];
        renderCards();
      }, function () {
        toast("카드를 불러오지 못했습니다.", true);
      });
  }

  function saveCard(item, c, btn, msg) {
    var badge = readField(item, "badge");
    var title = readField(item, "title");
    var desc = readField(item, "description");
    var cta = readField(item, "cta_label");
    var sort = readField(item, "sort_order");
    var vis = readField(item, "is_visible");
    var dateInput = readField(item, "card_date");

    if (!title.value.trim()) {
      setMsg(msg, "제목을 입력해 주세요.", "error");
      title.focus();
      return;
    }
    var dateVal = normalizeCardDate(dateInput ? dateInput.value : "");
    if (dateVal === null) {
      setMsg(msg, "발행일자는 YYYY.MM.DD 형식으로 입력해 주세요. (예: 2026.12.21)", "error");
      if (dateInput) dateInput.focus();
      return;
    }
    var sortNum = parseInt(sort.value, 10);
    if (isNaN(sortNum)) sortNum = 0;

    var now = new Date().toISOString();
    var payload = {
      badge: badge.value.trim(),
      title: title.value.trim(),
      description: desc.value.trim(),
      cta_label: cta.value.trim() || "도입 상담하기",
      sort_order: sortNum,
      is_visible: !!vis.checked,
      updated_at: now
    };

    var nextDates = {};
    Object.keys(cardDates).forEach(function (k) { nextDates[k] = cardDates[k]; });
    if (dateVal) nextDates[String(c.id)] = dateVal;
    else delete nextDates[String(c.id)];
    var dateRow = { key: "card_dates_json", value: JSON.stringify(nextDates), updated_at: now };

    setBusy(btn, true);
    setMsg(msg, "저장 중…", "");
    sb.from("trust_cards").update(payload).eq("id", c.id).select().then(function (res) {
      if (res.error) {
        setBusy(btn, false);
        setMsg(msg, "저장 실패: 관리자 권한·로그인을 확인해 주세요.", "error");
        toast("카드 저장에 실패했습니다.", true);
        return;
      }
      sb.from("site_settings").upsert([dateRow], { onConflict: "key" }).then(function (r2) {
        setBusy(btn, false);
        if (r2.error) {
          setMsg(msg, "카드는 저장했지만 발행일자 저장에 실패했습니다: " + translateAuthError(r2.error), "error");
          toast("발행일자 저장에 실패했습니다.", true);
          return;
        }
        Object.keys(payload).forEach(function (k) { c[k] = payload[k]; });
        cardDates = nextDates;
        var cDateInput = readField(item, "card_date");
        if (cDateInput) cDateInput.value = cardDateOf(c);
        setMsg(msg, "저장했습니다.", "ok");
        toast("카드 " + (cards.indexOf(c) + 1) + "을(를) 저장했습니다.");
        var hint = item.querySelector(".card-updated-hint");
        if (hint) hint.textContent = "최근 수정: " + formatDate(c.updated_at);
      }, function () {
        setBusy(btn, false);
        setMsg(msg, "저장 실패: 네트워크 연결을 확인해 주세요.", "error");
        toast("카드 저장에 실패했습니다.", true);
      });
    }, function () {
      setBusy(btn, false);
      setMsg(msg, "저장 실패: 네트워크 연결을 확인해 주세요.", "error");
      toast("카드 저장에 실패했습니다.", true);
    });
  }

  function deleteCard(item, c, btn) {
    var label = "카드 " + (cards.indexOf(c) + 1);
    if (!window.confirm(label + "을(를) 삭제할까요?\n삭제하면 홈페이지에서도 사라집니다.")) return;
    setBusy(btn, true);
    sb.from("trust_cards").delete().eq("id", c.id).select().then(function (res) {
      if (res.error) {
        setBusy(btn, false);
        toast("카드 삭제에 실패했습니다. 권한을 확인해 주세요.", true);
        return;
      }
      cards = cards.filter(function (x) { return x.id !== c.id; });
      renderCards();
      toast(label + "을(를) 삭제했습니다.");
    }, function () {
      setBusy(btn, false);
      toast("카드 삭제에 실패했습니다.", true);
    });
  }

  addCardBtn.addEventListener("click", function () {
    if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
    var payload = {
      badge: "새 배지",
      title: "새 카드 제목",
      description: "설명을 입력해 주세요.",
      cta_label: "도입 상담하기",
      sort_order: cards.length + 1,
      is_visible: true,
      updated_at: new Date().toISOString()
    };
    setBusy(addCardBtn, true);
    sb.from("trust_cards").insert(payload).select().single().then(function (res) {
      setBusy(addCardBtn, false);
      if (res.error) {
        toast("새 카드를 추가하지 못했습니다: " + (res.error.message || "권한을 확인해 주세요."), true);
        return;
      }
      cards.push(res.data);
      cards.sort(function (a, b) { return (a.sort_order - b.sort_order) || (a.id - b.id); });
      renderCards();
      toast("새 카드를 추가했습니다. 내용을 입력하고 저장하세요.");
      var newItem = cardsList.querySelector('[data-id="' + res.data.id + '"]');
      if (newItem) {
        var t = readField(newItem, "title");
        if (t) { t.focus(); t.select(); }
        if (newItem.scrollIntoView) newItem.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, function () {
      setBusy(addCardBtn, false);
      toast("새 카드를 추가하지 못했습니다.", true);
    });
  });

  /* ---------- [맞춤법 교정] 버튼 ---------- */
  var cardsFixBtn = $("#cardsFixBtn");
  if (cardsFixBtn) {
    cardsFixBtn.addEventListener("click", function () {
      fixSpellingIn(cardsList, cardsList);
    });
  }
  if (footerFixBtn && footerForm) {
    footerFixBtn.addEventListener("click", function () {
      fixSpellingIn(footerForm, footerForm);
    });
  }

  /* ---------- 문의 접수 내역 (public.inquiries) ---------- */
  function formatKst(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "");
    /* 브라우저 시간대와 무관하게 KST(UTC+9) 고정 표기 */
    var k = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    return k.getUTCFullYear() + "-" + pad2(k.getUTCMonth() + 1) + "-" + pad2(k.getUTCDate()) + " " + pad2(k.getUTCHours()) + ":" + pad2(k.getUTCMinutes());
  }

  function setInquiryBadge(node, count) {
    if (!node) return;
    node.textContent = count ? count + "건" : "";
    node.hidden = !count;
  }

  function renderInquiries() {
    if (!inquiriesList) return;
    inquiriesList.innerHTML = "";
    var rows = inquiries || [];
    setInquiryBadge(inquiriesCount, rows.length);
    setInquiryBadge(inquiriesTopCount, rows.length);
    if (!rows.length) {
      if (inquiriesEmpty) inquiriesEmpty.hidden = false;
      return;
    }
    if (inquiriesEmpty) inquiriesEmpty.hidden = true;

    rows.forEach(function (it) {
      if (!it) return;
      var card = el("article", "inquiry-item");
      card.setAttribute("data-id", String(it.id == null ? "" : it.id));

      var top = el("div", "inquiry-top");
      var who = el("div", "inquiry-who");
      who.appendChild(el("strong", "inquiry-name", it.name || "-"));
      who.appendChild(el("span", "inquiry-type", it.inquiry_type || "-"));
      top.appendChild(who);
      top.appendChild(el("time", "inquiry-time", formatKst(it.created_at)));
      card.appendChild(top);

      var meta = el("div", "inquiry-meta");
      var phoneText = String(it.phone || "");
      var tel = el("a", "inquiry-phone", phoneText || "-");
      tel.href = "tel:" + phoneText.replace(/[^0-9+]/g, "");
      meta.appendChild(tel);
      meta.appendChild(el("span", "inquiry-region", it.region || "-"));
      card.appendChild(meta);

      if (it.message) card.appendChild(el("p", "inquiry-msg", it.message));

      var actions = el("div", "inquiry-actions");
      var del = el("button", "abtn abtn-danger abtn-sm inquiry-del", "삭제");
      del.type = "button";
      del.setAttribute("aria-label", (it.name || "문의") + " 삭제");
      del.addEventListener("click", function () { deleteInquiry(it); });
      actions.appendChild(del);
      card.appendChild(actions);

      inquiriesList.appendChild(card);
    });
  }

  function showInquiriesError(err) {
    setMsg(inquiriesMsg, "문의 내역을 불러오지 못했습니다. " + translateAuthError(err), "error");
    if (inquiries.length) {
      renderInquiries();
    } else {
      if (inquiriesEmpty) inquiriesEmpty.hidden = true;
      setInquiryBadge(inquiriesCount, 0);
      setInquiryBadge(inquiriesTopCount, 0);
    }
  }

  function loadInquiries() {
    if (!inquiriesWrap) return;
    if (!currentSession) { inquiries = []; renderInquiries(); return; }
    if (inquiriesMsg) setMsg(inquiriesMsg, "", "");
    setBusy(inquiriesRefreshBtn, true);
    if (!inquiriesLoaded) {
      inquiriesList.innerHTML = "";
      if (inquiriesEmpty) inquiriesEmpty.hidden = true;
      setMsg(inquiriesMsg, "불러오는 중…", "");
    }
    sb.from("inquiries").select("*").order("created_at", { ascending: false }).limit(100)
      .then(function (res) {
        setBusy(inquiriesRefreshBtn, false);
        if (res && res.error) {
          showInquiriesError(res.error);
          return;
        }
        inquiries = (res && Array.isArray(res.data)) ? res.data : [];
        inquiriesLoaded = true;
        if (inquiriesMsg) setMsg(inquiriesMsg, "", "");
        renderInquiries();
      }, function (err) {
        setBusy(inquiriesRefreshBtn, false);
        showInquiriesError(err);
      });
  }

  function deleteInquiry(it) {
    if (!it || it.id == null) return;
    if (!window.confirm("이 문의를 삭제할까요?\n\n" + (it.name || "") + " · " + formatKst(it.created_at))) return;
    if (inquiriesMsg) setMsg(inquiriesMsg, "", "");
    sb.from("inquiries").delete().eq("id", it.id).then(function (res) {
      if (res && res.error) {
        setMsg(inquiriesMsg, "삭제하지 못했습니다. " + translateAuthError(res.error), "error");
        toast("문의를 삭제하지 못했습니다.", true);
        return;
      }
      inquiries = inquiries.filter(function (x) { return x && x.id !== it.id; });
      renderInquiries();
      toast("문의를 삭제했습니다.");
    }, function (err) {
      setMsg(inquiriesMsg, "삭제하지 못했습니다. " + translateAuthError(err), "error");
      toast("문의를 삭제하지 못했습니다.", true);
    });
  }

  if (inquiriesRefreshBtn) {
    inquiriesRefreshBtn.addEventListener("click", loadInquiries);
  }

  /* ---------- 아코디언 섹션 패널 (초기 모두 접힘 · 헤더 클릭 시 펼침) ---------- */
  function setAccOpen(panel, open) {
    var head = $(".acc-head", panel);
    var body = $(".acc-body", panel);
    var toggle = $(".acc-toggle", panel);
    if (!head || !body) return;
    panel.classList.toggle("is-open", open);
    head.setAttribute("aria-expanded", open ? "true" : "false");
    if ("inert" in body) body.inert = !open;
    if (toggle) toggle.textContent = open ? "▴ 접기" : "▾ 펼치기";
  }

  var accPanels = $all(".acc-panel");
  accPanels.forEach(function (panel) {
    var head = $(".acc-head", panel);
    var body = $(".acc-body", panel);
    if (!head || !body) return;

    setAccOpen(panel, false);
    head.addEventListener("click", function () {
      setAccOpen(panel, !panel.classList.contains("is-open"));
    });
  });

  /* 상단 '문의 접수 내역' 버튼: 문의 아코디언 펼치고 이동 */
  if (inquiriesTopBtn) {
    inquiriesTopBtn.addEventListener("click", function () {
      if (inquiriesPanel) setAccOpen(inquiriesPanel, true);
      var body = $("#accInquiriesBody");
      if (body && body.scrollIntoView) body.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
})();

  /* ---------- 모바일 확대(줌)·가로 흔들림 차단 ---------- */
  (function () {
    var doc = document;

    function prevent(e) { e.preventDefault(); }

    // 두 손가락 핀치 줌 차단
    doc.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length > 1) prevent(e);
    }, { passive: false });
    doc.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches.length > 1) prevent(e);
    }, { passive: false });

    // iOS Safari·구형 웹뷰 제스처 확대 차단
    ["gesturestart", "gesturechange", "gestureend"].forEach(function (type) {
      doc.addEventListener(type, prevent, { passive: false });
    });

    // 더블탭 확대 차단 (버튼·입력칸·링크 연속 탭은 방해하지 않음)
    var lastTouchEnd = 0;
    var DOUBLE_TAP_MS = 320;
    function isControl(target) {
      if (!target || typeof target.closest !== "function") return false;
      return !!target.closest("a, button, input, textarea, select, label, option, [role='button'], [role='tab'], .btn, .abtn, .tab, .switch, .consent");
    }
    doc.addEventListener("touchend", function (e) {
      var now = Date.now();
      if (now - lastTouchEnd <= DOUBLE_TAP_MS && (!e.touches || e.touches.length === 0) && !isControl(e.target)) {
        prevent(e);
      }
      lastTouchEnd = now;
    }, { passive: false });
    doc.addEventListener("dblclick", function (e) {
      if (!isControl(e.target)) prevent(e);
    }, { passive: false });
  })();

/* ---------- 어드민 바로가기 설치(PWA) ---------- */
(function () {
  var buttons = [
    document.getElementById("installAdminBtn"),
    document.getElementById("installAdminLoginBtn")
  ].filter(Boolean);
  var modal = document.getElementById("modalAdminInstallGuide");
  var standaloneNote = document.getElementById("adminInstallStandalone");
  var makeBtn = document.getElementById("adminInstallMakeBtn");
  var statusNote = document.getElementById("adminInstallStatus");
  var deferredPrompt = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }

  function openGuide() {
    if (!modal) return;
    if (standaloneNote) standaloneNote.hidden = !isStandalone();
    if (statusNote) { statusNote.hidden = true; statusNote.textContent = ""; }
    modal.hidden = false;
    document.body.classList.add("install-admin-modal-open");
    var closeBtn = modal.querySelector("[data-install-close]");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeGuide() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("install-admin-modal-open");
  }

  function markInstalled() {
    deferredPrompt = null;
    buttons.forEach(function (btn) { btn.textContent = "✅ 어드민 바로가기 설치됨"; });
  }

  function promptInstall(e) {
    if (!deferredPrompt) return false;
    // 크롬 계열: 브라우저 설치 팝업을 바로 띄운다
    if (e) e.preventDefault();
    var promptEvent = deferredPrompt;
    deferredPrompt = null;
    try { promptEvent.prompt(); } catch (err) {}
    if (promptEvent.userChoice && promptEvent.userChoice.then) {
      promptEvent.userChoice.then(function () {}, function () {});
    }
    return true;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
  });

  window.addEventListener("appinstalled", markInstalled);

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      if (promptInstall(e)) return;
      // beforeinstallprompt가 없는 경우(iOS Safari 등)·이미 설치된 경우: 안내 모달을 띄운다
      openGuide();
    });
  });

  // 안내 모달의 [바로가기 만들기]: 설치 팝업이 잡혀 있으면 띄우고,
  // 아니면(이미 홈페이지 앱이 설치된 경우 등) 크롬 메뉴 안내를 보여 준다
  if (makeBtn) {
    makeBtn.addEventListener("click", function () {
      if (promptInstall()) {
        closeGuide();
        return;
      }
      if (statusNote) {
        statusNote.hidden = false;
        statusNote.textContent = "브라우저 오른쪽 위 ⋮ → 홈 화면에 추가를 눌러 어드민 아이콘을 따로 추가해 주세요.";
      }
      var firstStep = modal && modal.querySelector(".install-admin-guide-list li");
      if (firstStep && firstStep.scrollIntoView) {
        firstStep.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }

  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("[data-install-close]")) closeGuide();
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeGuide();
  });

  // 서비스워커 등록 (/admin/ 스코프, network-first 패스스루)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
})();
