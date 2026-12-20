/* =========================================================
   래티브플랫폼 — 인터랙션
   · 모달(이용약관·개인정보처리방침·환불 규정)
   · 문의 폼(문자·전화·복사)  · 스크롤 내비게이션
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.RAETIVE_CONFIG || {};
  var SMS_LINK = CFG.smsLink || "sms:16881825";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- 헤더 상태 ---------- */
  var header = $("#siteHeader");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
    updateActiveNav();
  }

  var navLinks = $all(".nav a");
  var sectionIds = ["solution", "news", "download", "contact"];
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
