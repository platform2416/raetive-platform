/* =========================================================
   래티브플랫폼 — 인터랙션
   · 모달(약관·결제 안내)  · 토스페이먼츠 결제창 연동
   · 문의 폼(문자·전화·복사)  · 스크롤 내비게이션
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.RAETIVE_CONFIG || {};
  var TEL = CFG.tel || "1688-1825";
  var TEL_LINK = CFG.telLink || "tel:16881825";
  var SMS_LINK = CFG.smsLink || "sms:16881825";

  var PLANS = {
    setup: { name: "도입 패키지", amount: 3300000, unit: "1회 · VAT 별도", orderName: "래티브플랫폼 도입 패키지" },
    monthly: { name: "월 운영 플랜", amount: 550000, unit: "월 · VAT 별도", orderName: "래티브플랫폼 월 운영 플랜" },
    yearly: { name: "연간 운영 플랜", amount: 5500000, unit: "년 · VAT 별도", orderName: "래티브플랫폼 연간 운영 플랜" }
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function won(n) { return Number(n).toLocaleString("ko-KR"); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ---------- 헤더 상태 ---------- */
  var header = $("#siteHeader");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
    updateActiveNav();
  }

  var navLinks = $all(".nav a");
  var sectionIds = ["solutions", "pricing", "download", "contact"];
  function updateActiveNav() {
    var pos = window.scrollY + (window.innerHeight * 0.32);
    var current = "";
    for (var i = 0; i < sectionIds.length; i++) {
      var el = document.getElementById(sectionIds[i]);
      if (el && el.offsetTop <= pos) current = sectionIds[i];
    }
    navLinks.forEach(function (a) {
      var href = a.getAttribute("href") || "";
      a.classList.toggle("active", href === "#" + current);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 스크롤 등장 효과 ---------- */
  var revealEls = $all(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -36px 0px" });
    revealEls.forEach(function (el, i) {
      var group = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(group, 4) * 55 + "ms";
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 모달 ---------- */
  var lastFocus = null;
  function openModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    var closeBtn = $(".modal-close", modal);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
    if (!$all(".modal").some(function (m) { return !m.hidden; })) {
      document.body.classList.remove("no-scroll");
    }
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus({ preventScroll: true });
    }
  }
  function closeAllModals() {
    $all(".modal").forEach(function (m) { m.hidden = true; });
    document.body.classList.remove("no-scroll");
  }

  document.addEventListener("click", function (e) {
    var opener = e.target.closest ? e.target.closest(".js-modal") : null;
    if (opener) {
      e.preventDefault();
      openModal(opener.getAttribute("data-modal"));
      return;
    }
    var closer = e.target.closest ? e.target.closest("[data-close]") : null;
    if (closer) {
      var modal = closer.closest(".modal");
      if (modal) closeModal(modal);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      var open = $all(".modal").filter(function (m) { return !m.hidden; })[0];
      if (open) closeModal(open);
      return;
    }
    if (e.key === "Tab") {
      var current = $all(".modal").filter(function (m) { return !m.hidden; })[0];
      if (!current) return;
      var focusable = $all("a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex='-1'])", current)
        .filter(function (el) { return el.offsetParent !== null; });
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- 토스페이먼츠 결제 ---------- */
  function getCustomerKey() {
    var key = "";
    try {
      key = window.localStorage.getItem("raetive_customer_key") || "";
      if (!key) {
        key = "RAETIVE-" + Math.random().toString(36).slice(2, 10).toUpperCase();
        window.localStorage.setItem("raetive_customer_key", key);
      }
    } catch (err) {
      key = "RAETIVE-" + Math.random().toString(36).slice(2, 10).toUpperCase();
    }
    return key;
  }

  function makeOrderId(planKey) {
    var d = new Date();
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return "RAETIVE-" + planKey.toUpperCase() + "-" +
      d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" +
      pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) +
      "-" + Math.floor(1000 + Math.random() * 9000);
  }

  function paySummaryHtml(plan) {
    return '<p class="ps-plan">선택한 플랜</p>' +
      '<p class="ps-name">' + esc(plan.name) + '</p>' +
      '<p class="ps-amount">' + won(plan.amount) + '원<small>' + esc(plan.unit) + '</small></p>';
  }

  function showPayGuide(planKey, notice) {
    var plan = PLANS[planKey] || PLANS.monthly;
    $("#paySummary").innerHTML = paySummaryHtml(plan);
    $("#payBody").innerHTML =
      (notice ? '<p class="pay-fail">' + esc(notice) + '</p>' : "") +
      '<p>카드 결제는 <strong>토스페이먼츠 보안 결제창</strong>으로 진행될 예정이며, 현재는 가맹점 심사 준비 단계입니다.</p>' +
      '<p>심사가 완료되면 이 버튼에서 카드 결제가 바로 열립니다. 지금 도입을 원하시면 아래 상담으로 안내드립니다.</p>' +
      '<ul class="pay-methods">' +
        '<li><b>전화 상담</b><span>' + esc(TEL) + ' · 평일 09:00~18:00</span></li>' +
        '<li><b>문자 상담</b><span>선택한 플랜과 지역을 문자로 보내 주세요</span></li>' +
        '<li><b>계좌·세금계산서</b><span>상담 후 계좌 이체·세금계산서 발행 안내</span></li>' +
      '</ul>' +
      '<p class="pay-notice">표시 금액은 예시이며 부가세 별도입니다. 상담을 통해 최종 금액과 도입 범위를 확정합니다.</p>';
    $("#payActions").innerHTML =
      '<a class="btn btn-gold" href="' + TEL_LINK + '">전화 상담 ' + esc(TEL) + '</a>' +
      '<a class="btn btn-outline" href="' + SMS_LINK + '?body=' + encodeURIComponent("[래티브플랫폼 도입 문의] " + plan.name) + '">문자 상담</a>' +
      '<button class="btn btn-ghost" type="button" id="payGoContact">도입 문의 남기기</button>';
    var goBtn = $("#payGoContact");
    if (goBtn) {
      goBtn.addEventListener("click", function () {
        closeAllModals();
        var target = document.getElementById("contact");
        if (target) target.scrollIntoView({ behavior: "smooth" });
        var typeSel = $("#cf-type");
        if (typeSel) { typeSel.value = "지사 창업"; }
      });
    }
    openModal("modalPay");
  }

  function showPaySuccess(info) {
    $("#paySummary").innerHTML =
      '<p class="ps-plan">결제 접수 완료</p>' +
      '<p class="ps-name">' + esc(info.orderName || "래티브플랫폼 이용료") + '</p>' +
      '<p class="ps-amount">' + won(info.amount || 0) + '원<small>결제 완료</small></p>';
    $("#payBody").innerHTML =
      '<p class="pay-ok">결제가 정상적으로 접수되었습니다. 담당자가 확인 후 안내드립니다.</p>' +
      '<p>주문번호: <strong>' + esc(info.orderId || "-") + '</strong></p>' +
      '<p class="pay-notice">영수증과 세금계산서는 고객센터 ' + esc(TEL) + '로 문의해 주세요.</p>';
    $("#payActions").innerHTML =
      '<button class="btn btn-gold" type="button" data-close>확인</button>' +
      '<a class="btn btn-outline" href="' + TEL_LINK + '">전화 상담</a>';
    openModal("modalPay");
  }

  function showPayFail(info) {
    $("#paySummary").innerHTML =
      '<p class="ps-plan">카드 결제</p>' +
      '<p class="ps-name">' + esc(info.orderName || "결제가 진행되지 않았습니다") + '</p>';
    $("#payBody").innerHTML =
      '<p class="pay-fail">' + esc(info.message || "결제가 취소되었거나 처리되지 않았습니다.") + '</p>' +
      '<p>' + (info.code ? '오류 코드: ' + esc(info.code) + '<br>' : '') + '다시 시도하시거나 ' + esc(TEL) + '로 연락 주시면 도와드립니다.</p>';
    $("#payActions").innerHTML =
      '<a class="btn btn-gold" href="' + TEL_LINK + '">전화 상담 ' + esc(TEL) + '</a>' +
      '<button class="btn btn-ghost" type="button" data-close>닫기</button>';
    openModal("modalPay");
  }

  function requestCardPayment(planKey) {
    var plan = PLANS[planKey] || PLANS.monthly;
    var clientKey = CFG.tossClientKey;

    if (!clientKey || typeof window.TossPayments !== "function") {
      showPayGuide(planKey);
      return;
    }

    var base = (window.location.origin + window.location.pathname).replace(/\/index\.html$/, "/");
    var successUrl = CFG.successUrl || (base + "?payment=success");
    var failUrl = CFG.failUrl || (base + "?payment=fail");

    try {
      var tossPayments = window.TossPayments(clientKey);
      var payment = tossPayments.payment({ customerKey: getCustomerKey() });
      var orderId = makeOrderId(planKey);
      var request = payment.requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: plan.amount },
        orderId: orderId,
        orderName: plan.orderName,
        successUrl: successUrl,
        failUrl: failUrl
      });
      if (request && typeof request.catch === "function") {
        request.catch(function (err) {
          if (err && err.code === "USER_CANCEL") return;
          showPayGuide(planKey, (err && err.message) ? err.message : "결제창을 여는 중 문제가 발생했습니다.");
        });
      }
    } catch (err) {
      showPayGuide(planKey, (err && err.message) ? err.message : "결제창을 여는 중 문제가 발생했습니다.");
    }
  }

  $all(".js-pay").forEach(function (btn) {
    btn.addEventListener("click", function () {
      requestCardPayment(btn.getAttribute("data-plan") || "monthly");
    });
  });

  /* 결제창에서 돌아온 경우 */
  (function handlePaymentReturn() {
    var params;
    try { params = new URLSearchParams(window.location.search); } catch (err) { return; }
    var state = params.get("payment");
    if (!state) return;

    function planNameFromOrder(orderId) {
      var map = { SETUP: PLANS.setup, MONTHLY: PLANS.monthly, YEARLY: PLANS.yearly };
      var parts = String(orderId || "").split("-");
      var plan = map[parts[1]] || null;
      return plan ? plan.orderName : "";
    }

    if (state === "success") {
      var orderId = params.get("orderId") || "";
      showPaySuccess({
        orderId: orderId,
        orderName: planNameFromOrder(orderId),
        amount: Number(params.get("amount") || 0)
      });
    } else if (state === "fail") {
      showPayFail({
        code: params.get("code") || "",
        message: params.get("message") || "결제가 취소되었거나 처리되지 않았습니다.",
        orderName: ""
      });
    }
    try {
      params.delete("payment"); params.delete("paymentKey"); params.delete("orderId");
      params.delete("amount"); params.delete("code"); params.delete("message");
      var qs = params.toString();
      history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + window.location.hash);
    } catch (err) {}
  })();

  /* ---------- 문의 폼 ---------- */
  var form = $("#contactForm");
  if (form) {
    var errorBox = $("#formError");
    var resultBox = $("#contactResult");
    var resultText = $("#resultText");
    var resultSms = $("#resultSms");
    var copyBtn = $("#copyResult");
    var copyMsg = $("#copyMsg");

    function showError(msg, field) {
      errorBox.textContent = msg;
      errorBox.hidden = false;
      if (field) field.focus({ preventScroll: false });
    }
    function clearError() {
      errorBox.hidden = true;
      errorBox.textContent = "";
    }

    $all("input, select, textarea", form).forEach(function (el) {
      el.addEventListener("input", function () {
        el.classList.remove("invalid");
        clearError();
      });
      el.addEventListener("change", function () {
        el.classList.remove("invalid");
        clearError();
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearError();

      var name = $("#cf-name");
      var phone = $("#cf-phone");
      var region = $("#cf-region");
      var type = $("#cf-type");
      var message = $("#cf-message");
      var consent = $("#cf-consent");

      [name, phone, region, type].forEach(function (el) { el.classList.remove("invalid"); });

      if (!name.value.trim()) { name.classList.add("invalid"); showError("이름 또는 상호를 입력해 주세요.", name); return; }
      if (!phone.value.trim()) { phone.classList.add("invalid"); showError("연락처를 입력해 주세요.", phone); return; }
      if (!/^[0-9+\-\s()]{8,20}$/.test(phone.value.trim())) { phone.classList.add("invalid"); showError("연락처를 숫자로 정확히 입력해 주세요.", phone); return; }
      if (!region.value.trim()) { region.classList.add("invalid"); showError("지역을 입력해 주세요. (예: 서울 강남구)", region); return; }
      if (!type.value) { type.classList.add("invalid"); showError("문의 유형을 선택해 주세요.", type); return; }
      if (!consent.checked) { showError("개인정보 수집·이용에 동의해 주세요.", consent); return; }

      var lines = [
        "[래티브플랫폼 문의]",
        "· 이름/상호: " + name.value.trim(),
        "· 연락처: " + phone.value.trim(),
        "· 지역: " + region.value.trim(),
        "· 문의 유형: " + type.value
      ];
      if (message.value.trim()) lines.push("· 문의 내용: " + message.value.trim().replace(/\s+/g, " "));

      var text = lines.join("\n");
      resultText.value = text;
      resultSms.href = SMS_LINK + "?body=" + encodeURIComponent(text);
      resultBox.hidden = false;
      copyMsg.hidden = true;
      resultBox.scrollIntoView({ behavior: "smooth", block: "center" });
      resultSms.focus({ preventScroll: true });
    });

    copyBtn.addEventListener("click", function () {
      var text = resultText.value;
      function done(ok) {
        copyMsg.textContent = ok ? "복사되었습니다. 문자나 메신저에 붙여 넣어 보내 주세요." : "복사가 되지 않으면 내용을 길게 눌러 직접 복사해 주세요.";
        copyMsg.hidden = false;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    });
  }

  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      done(ok);
    } catch (err) {
      done(false);
    }
  }

  /* ---------- 부드러운 내부 이동(헤더 높이 보정) ---------- */
  $all('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var href = link.getAttribute("href");
      if (!href || href === "#") return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      try { history.replaceState(null, "", href); } catch (err) {}
    });
  });
})();
