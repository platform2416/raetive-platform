/* =========================================================
   래티브플랫폼 — 인터랙션
   · 모달(이용약관·개인정보처리방침·환불 규정)
   · 문의 폼(문자·전화·복사)  · 스크롤 내비게이션
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.RAETIVE_CONFIG || {};
  var SMS_LINK = CFG.smsLink || "sms:16881825";

  /* ---------- 연락처 표시·링크 반영 ---------- */
  function digitsOf(v) { return String(v == null ? "" : v).replace(/[^0-9]/g, ""); }
  function formatTel(d) {
    if (d.length === 11) return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
    if (d.length === 10) return d.slice(0, 2) === "02" ? d.slice(0, 2) + "-" + d.slice(2, 6) + "-" + d.slice(6) : d.slice(0, 3) + "-" + d.slice(3, 6) + "-" + d.slice(6);
    if (d.length === 8) return d.slice(0, 4) + "-" + d.slice(4);
    if (d.length === 9) return d.slice(0, 2) + "-" + d.slice(2, 5) + "-" + d.slice(5);
    return d;
  }
  function applyTel(raw) {
    var digits = digitsOf(raw);
    if (!digits) return;
    var pretty = formatTel(digits);
    SMS_LINK = "sms:" + digits;
    CFG.tel = pretty;
    CFG.telLink = "tel:" + digits;
    CFG.smsLink = SMS_LINK;
    $all("[data-tel-text]").forEach(function (el) { el.textContent = pretty; });
    $all("[data-tel-link]").forEach(function (el) { el.setAttribute("href", "tel:" + digits); });
    $all("[data-sms-link]").forEach(function (el) { el.setAttribute("href", "sms:" + digits); });
  }

  /* ---------- Supabase 콘텐츠 동기화 ---------- */
  function fetchJson(url) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 5000) : null;
    var opts = {
      headers: {
        apikey: CFG.supabaseKey,
        Authorization: "Bearer " + CFG.supabaseKey,
        Accept: "application/json"
      },
      cache: "no-store"
    };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(url, opts).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function renderCards(cards) {
    var grid = $("#news .news-grid");
    if (!grid) return;
    var frag = document.createDocumentFragment();
    cards.forEach(function (c) {
      if (!c) return;
      var card = document.createElement("article");
      card.className = "news-card reveal in";

      var meta = document.createElement("div");
      meta.className = "news-meta";
      if (c.badge) {
        var badge = document.createElement("span");
        badge.className = "news-source";
        badge.textContent = c.badge;
        meta.appendChild(badge);
      }
      card.appendChild(meta);

      var h3 = document.createElement("h3");
      h3.textContent = c.title || "";
      card.appendChild(h3);

      var p = document.createElement("p");
      p.textContent = c.description || "";
      card.appendChild(p);

      var a = document.createElement("a");
      a.className = "news-link news-link-gold";
      a.href = "#contact";
      a.appendChild(document.createTextNode(c.cta_label || "도입 상담하기"));
      a.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>');
      card.appendChild(a);

      frag.appendChild(card);
    });
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    grid.appendChild(frag);
  }

  function setHeroTitle(text) {
    var h1 = $("#hero-title");
    if (!h1 || !text) return;
    var lines = String(text).split(/\r?\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) return;
    while (h1.firstChild) h1.removeChild(h1.firstChild);
    lines.forEach(function (line, i) {
      if (i > 0) h1.appendChild(document.createElement("br"));
      if (i === lines.length - 1 && lines.length > 1) {
        var span = document.createElement("span");
        span.className = "grad-text";
        span.textContent = line;
        h1.appendChild(span);
      } else {
        h1.appendChild(document.createTextNode(line));
      }
    });
  }

  var FOOTER_DEFAULTS = {
    footer_company: "래티브플랫폼",
    footer_biz_no: "등록 예정",
    footer_ceo: "윤중현",
    footer_tel: "1688-1825",
    footer_address: "사업장 주소 입력"
  };

  function renderFooterBiz(map) {
    var line = $("#footerBizLine");
    if (!line) return;
    function pick(key) {
      var v = map && map[key];
      if (v != null && String(v).trim() !== "") return String(v).trim();
      return FOOTER_DEFAULTS[key];
    }
    var items = [
      ["상호", pick("footer_company")],
      ["사업자등록번호", pick("footer_biz_no")],
      ["대표자", pick("footer_ceo")],
      ["연락처", pick("footer_tel")],
      ["주소", pick("footer_address")]
    ];
    while (line.firstChild) line.removeChild(line.firstChild);
    items.forEach(function (it, i) {
      if (i > 0) line.appendChild(document.createTextNode(" | "));
      line.appendChild(document.createTextNode(it[0] + ": " + it[1]));
    });
  }

  function loadContent() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey || typeof fetch !== "function") return;
    var base = String(CFG.supabaseUrl).replace(/\/$/, "") + "/rest/v1/";

    fetchJson(base + "trust_cards?select=*&is_visible=eq.true&order=sort_order.asc")
      .then(function (rows) { if (Array.isArray(rows) && rows.length) renderCards(rows); })
      .catch(function () { /* 실패 시 HTML 기본 카드 유지 */ });

    fetchJson(base + "site_settings?select=*")
      .then(function (rows) {
        if (!Array.isArray(rows)) return;
        var map = {};
        rows.forEach(function (r) { if (r && r.key) map[r.key] = r.value; });
        if (map.hero_title) setHeroTitle(map.hero_title);
        if (map.hero_sub) { var heroSub = $("#hero-sub"); if (heroSub) heroSub.textContent = map.hero_sub; }
        if (map.news_title) { var newsTitle = $("#news-title"); if (newsTitle) newsTitle.textContent = map.news_title; }
        if (map.news_sub) { var newsSub = $("#news-sub"); if (newsSub) newsSub.textContent = map.news_sub; }
        if (map.contact_tel) applyTel(map.contact_tel);
        renderFooterBiz(map);
      })
      .catch(function () { /* 실패 시 HTML 기본값 유지 */ });
  }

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

  /* ---------- Supabase 콘텐츠 반영(실패 시 기본 HTML 유지) ---------- */
  loadContent();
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
