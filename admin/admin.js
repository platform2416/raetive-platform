/* =========================================================
   래티브플랫폼 — 관리자
   · 이메일 인증코드(OTP) / 비밀번호 로그인
   · 비밀번호 설정·변경
   · site_settings(홈페이지 문구·연락처) 수정
   · trust_cards(신뢰 카드) 추가·수정·삭제·정렬·노출
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.RAETIVE_CONFIG || {};
  var DEFAULT_EMAIL = CFG.adminEmail || "platform2416@gmail.com";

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

  var otpForm = $("#otpForm");
  var otpEmail = $("#otpEmail");
  var otpStep1 = $("#otpStep1");
  var otpStep2 = $("#otpStep2");
  var otpCode = $("#otpCode");
  var sendOtpBtn = $("#sendOtpBtn");
  var verifyOtpBtn = $("#verifyOtpBtn");
  var resendOtpBtn = $("#resendOtpBtn");

  var pwForm = $("#pwForm");
  var pwEmail = $("#pwEmail");
  var pwPassword = $("#pwPassword");
  var pwLoginBtn = $("#pwLoginBtn");

  var pwChangeForm = $("#pwChangeForm");
  var newPassword = $("#newPassword");
  var newPassword2 = $("#newPassword2");
  var pwSaveBtn = $("#pwSaveBtn");
  var pwChangeMsg = $("#pwChangeMsg");

  var settingsForm = $("#settingsForm");
  var settingsSaveBtn = $("#settingsSaveBtn");
  var settingsMsg = $("#settingsMsg");

  var cardsList = $("#cardsList");
  var cardsEmpty = $("#cardsEmpty");
  var addCardBtn = $("#addCardBtn");

  otpEmail.value = DEFAULT_EMAIL;
  pwEmail.value = DEFAULT_EMAIL;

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

  function translateAuthError(err) {
    var s = String((err && (err.message || err.error_description || err.msg || err.msg)) || "");
    if (/Invalid login credentials/i.test(s)) return "이메일 또는 비밀번호가 올바르지 않습니다.";
    if (/Email logins are disabled|Email not confirmed/i.test(s)) return "이메일 로그인이 허용되지 않았습니다.";
    if (/Signups not allowed|Signup.*disabled/i.test(s)) return "등록된 관리자 계정이 아닙니다.";
    if (/Token has expired|invalid.*token|otp.*expired|expired/i.test(s)) return "인증코드가 올바르지 않거나 만료되었습니다. 코드를 다시 받아 주세요.";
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
  var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  /* ---------- 탭 전환 ---------- */
  function switchTab(name) {
    $all(".tab").forEach(function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    otpForm.hidden = name !== "otp";
    pwForm.hidden = name !== "pw";
    setMsg(loginMsg, "", "");
  }
  $all(".tab").forEach(function (t) {
    t.addEventListener("click", function () { switchTab(t.getAttribute("data-tab")); });
  });

  /* ---------- 이메일 인증코드(OTP) ---------- */
  function sendOtp(btn) {
    var email = otpEmail.value.trim();
    if (!email) { setMsg(loginMsg, "관리자 이메일을 입력해 주세요.", "error"); return; }
    setBusy(btn, true);
    setMsg(loginMsg, "인증코드를 보내는 중…", "");
    sb.auth.signInWithOtp({ email: email, options: { shouldCreateUser: false } })
      .then(function (res) {
        setBusy(btn, false);
        if (res.error) { setMsg(loginMsg, translateAuthError(res.error), "error"); return; }
        otpStep1.hidden = true;
        otpStep2.hidden = false;
        otpCode.value = "";
        setMsg(loginMsg, "메일로 보낸 6자리 인증코드를 입력해 주세요.", "ok");
        otpCode.focus();
      }, function (err) {
        setBusy(btn, false);
        setMsg(loginMsg, translateAuthError(err), "error");
      });
  }

  function verifyOtp() {
    var email = otpEmail.value.trim();
    var code = (otpCode.value || "").replace(/[^0-9]/g, "");
    otpCode.value = code;
    if (!/^[0-9]{6}$/.test(code)) {
      setMsg(loginMsg, "메일로 받은 6자리 숫자 인증코드를 입력해 주세요.", "error");
      otpCode.focus();
      return;
    }
    setBusy(verifyOtpBtn, true);
    setMsg(loginMsg, "인증코드를 확인하는 중…", "");
    sb.auth.verifyOtp({ email: email, token: code, type: "email" })
      .then(function (res) {
        setBusy(verifyOtpBtn, false);
        if (res.error) { setMsg(loginMsg, translateAuthError(res.error), "error"); return; }
        applySession(res.data && res.data.session);
      }, function (err) {
        setBusy(verifyOtpBtn, false);
        setMsg(loginMsg, translateAuthError(err), "error");
      });
  }

  otpForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (otpStep2.hidden) sendOtp(sendOtpBtn);
    else verifyOtp();
  });

  resendOtpBtn.addEventListener("click", function () { sendOtp(resendOtpBtn); });

  otpCode.addEventListener("input", function () {
    var clean = otpCode.value.replace(/[^0-9]/g, "").slice(0, 6);
    if (otpCode.value !== clean) otpCode.value = clean;
  });

  /* ---------- 비밀번호 로그인 ---------- */
  pwForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = pwEmail.value.trim();
    var pw = pwPassword.value;
    if (!email || !pw) { setMsg(loginMsg, "이메일과 비밀번호를 입력해 주세요.", "error"); return; }
    setBusy(pwLoginBtn, true);
    setMsg(loginMsg, "로그인하는 중…", "");
    sb.auth.signInWithPassword({ email: email, password: pw })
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
    otpStep1.hidden = false;
    otpStep2.hidden = true;
    otpCode.value = "";
    pwPassword.value = "";
    newPassword.value = "";
    newPassword2.value = "";
    setMsg(pwChangeMsg, "", "");
    setMsg(settingsMsg, "", "");
    setMsg(loginMsg, "", "");
  }

  function applySession(session) {
    var loggedIn = !!(session && session.user);
    var wasLoggedIn = !adminView.hidden;
    currentSession = loggedIn ? session : null;

    loginView.hidden = loggedIn;
    adminView.hidden = !loggedIn;
    logoutBtn.hidden = !loggedIn;

    if (loggedIn) {
      userEmail.textContent = session.user.email || DEFAULT_EMAIL;
      if (!wasLoggedIn) {
        resetLoginForms();
        loadSettings();
        loadCards();
      }
    } else if (wasLoggedIn) {
      cards = [];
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
    setTimeout(function () { applySession(session); }, 0);
  });
  sb.auth.getSession().then(function (res) {
    applySession(res && res.data && res.data.session);
  }, function () {
    applySession(null);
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

  /* ---------- site_settings ---------- */
  function loadSettings() {
    sb.from("site_settings").select("key,value").then(function (res) {
      if (res.error) {
        setMsg(settingsMsg, "설정을 불러오지 못했습니다. " + translateAuthError(res.error), "error");
        return;
      }
      var map = {};
      (res.data || []).forEach(function (r) { if (r && r.key) map[r.key] = r.value; });
      $all("[data-setting]").forEach(function (input) {
        var k = input.getAttribute("data-setting");
        if (Object.prototype.hasOwnProperty.call(map, k) && map[k] != null) input.value = map[k];
      });
    }, function (err) {
      setMsg(settingsMsg, "설정을 불러오지 못했습니다. " + translateAuthError(err), "error");
    });
  }

  settingsForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!currentSession) { setMsg(settingsMsg, "로그인이 필요합니다.", "error"); return; }
    var now = new Date().toISOString();
    var rows = $all("[data-setting]").map(function (input) {
      return { key: input.getAttribute("data-setting"), value: input.value.trim(), updated_at: now };
    });
    setBusy(settingsSaveBtn, true);
    setMsg(settingsMsg, "저장 중…", "");
    sb.from("site_settings").upsert(rows, { onConflict: "key" }).then(function (res) {
      setBusy(settingsSaveBtn, false);
      if (res.error) {
        setMsg(settingsMsg, "저장 실패: " + translateAuthError(res.error), "error");
        toast("저장에 실패했습니다.", true);
        return;
      }
      setMsg(settingsMsg, "저장했습니다.", "ok");
      toast("홈페이지 문구·연락처를 저장했습니다.");
    }, function (err) {
      setBusy(settingsSaveBtn, false);
      setMsg(settingsMsg, "저장 실패: " + translateAuthError(err), "error");
      toast("저장에 실패했습니다.", true);
    });
  });

  /* ---------- trust_cards ---------- */
  var cards = [];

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
    cards.forEach(function (c) { cardsList.appendChild(buildCard(c)); });
  }

  function buildCard(c) {
    var item = el("article", "card-item");
    item.setAttribute("data-id", String(c.id));

    var head = el("div", "card-item-head");
    head.appendChild(el("span", "card-id", "카드 #" + c.id));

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

    var row2 = el("div", "card-row");
    var sort = makeInput("input", "sort_order", c.sort_order == null ? 0 : c.sort_order, "");
    sort.type = "number";
    sort.step = "1";
    sort.inputMode = "numeric";
    row2.appendChild(fieldWrap("정렬 순서", sort));

    var meta = el("div", "field");
    meta.appendChild(el("p", "field-hint", "최근 수정: " + formatDate(c.updated_at)));
    row2.appendChild(meta);
    item.appendChild(row2);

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

    if (!title.value.trim()) {
      setMsg(msg, "제목을 입력해 주세요.", "error");
      title.focus();
      return;
    }
    var sortNum = parseInt(sort.value, 10);
    if (isNaN(sortNum)) sortNum = 0;

    var payload = {
      badge: badge.value.trim(),
      title: title.value.trim(),
      description: desc.value.trim(),
      cta_label: cta.value.trim() || "도입 상담하기",
      sort_order: sortNum,
      is_visible: !!vis.checked,
      updated_at: new Date().toISOString()
    };

    setBusy(btn, true);
    setMsg(msg, "저장 중…", "");
    sb.from("trust_cards").update(payload).eq("id", c.id).select().then(function (res) {
      setBusy(btn, false);
      if (res.error) {
        setMsg(msg, "저장 실패: 관리자 권한·로그인을 확인해 주세요.", "error");
        toast("카드 저장에 실패했습니다.", true);
        return;
      }
      Object.keys(payload).forEach(function (k) { c[k] = payload[k]; });
      setMsg(msg, "저장했습니다.", "ok");
      toast("카드 #" + c.id + "을(를) 저장했습니다.");
      var hint = item.querySelector(".field-hint");
      if (hint) hint.textContent = "최근 수정: " + formatDate(c.updated_at);
    }, function () {
      setBusy(btn, false);
      setMsg(msg, "저장 실패: 네트워크 연결을 확인해 주세요.", "error");
      toast("카드 저장에 실패했습니다.", true);
    });
  }

  function deleteCard(item, c, btn) {
    if (!window.confirm("카드 #" + c.id + "을(를) 삭제할까요?\n삭제하면 홈페이지에서도 사라집니다.")) return;
    setBusy(btn, true);
    sb.from("trust_cards").delete().eq("id", c.id).select().then(function (res) {
      if (res.error) {
        setBusy(btn, false);
        toast("카드 삭제에 실패했습니다. 권한을 확인해 주세요.", true);
        return;
      }
      cards = cards.filter(function (x) { return x.id !== c.id; });
      renderCards();
      toast("카드 #" + c.id + "을(를) 삭제했습니다.");
    }, function () {
      setBusy(btn, false);
      toast("카드 삭제에 실패했습니다.", true);
    });
  }

  addCardBtn.addEventListener("click", function () {
    if (!currentSession) { toast("로그인이 필요합니다.", true); return; }
    var maxSort = 0;
    cards.forEach(function (c) {
      var n = parseInt(c.sort_order, 10);
      if (!isNaN(n) && n > maxSort) maxSort = n;
    });
    var payload = {
      badge: "새 배지",
      title: "새 카드 제목",
      description: "설명을 입력해 주세요.",
      cta_label: "도입 상담하기",
      sort_order: maxSort + 1,
      is_visible: false,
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
})();
