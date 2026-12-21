/* =========================================================
   래티브플랫폼 — 인터랙션
   · 히어로 배경 영상(스토리 무한 반복·음소거 토글) · 히어로 캔버스(배차 빛줄기·노드 펄스) · 숫자 카운트업
   · 역할별 좌우 슬라이더(탭·화살표·점·스와이프·자동전환)
   · 소식 슬라이드(모바일) · 스크롤 리빌(폴백 포함)
   · 모달(이용약관·개인정보처리방침·환불 규정)
   · 문의 폼(문자·전화·복사) · 스크롤 내비게이션
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.RAETIVE_CONFIG || {};
  var SMS_LINK = CFG.smsLink || "sms:16881825";
  var newsSlider = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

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

  /* ---------- 카카오톡 상담 링크 반영 ---------- */
  var KAKAO_DEFAULT_URL = "https://open.kakao.com/o/sqZhHn2i";
  function applyKakao(raw) {
    var btns = $all("[data-kakao-link]");
    if (!btns.length) return;
    var val = String(raw == null ? "" : raw).trim();
    /* 빈 문자열로 저장되면 카톡 버튼 숨김 */
    if (!val) {
      btns.forEach(function (el) { el.hidden = true; });
      return;
    }
    /* http(s) 주소만 허용, 주소에 스킴이 없으면 https://를 붙임 */
    if (!/^https?:\/\//i.test(val)) {
      val = /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(val) ? "https://" + val : KAKAO_DEFAULT_URL;
    }
    btns.forEach(function (el) {
      el.hidden = false;
      el.setAttribute("href", val);
    });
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

  /* ---------- 기준 카드 발행일자 (site_settings.card_dates_json → 없으면 updated_at) ---------- */
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function normalizeCardDate(value) {
    var s = String(value == null ? "" : value).trim();
    if (!s) return "";
    var digits = s.replace(/[^0-9]/g, "");
    if (digits.length === 8) return digits.slice(0, 4) + "." + digits.slice(4, 6) + "." + digits.slice(6, 8);
    return null;
  }

  function cardDateFromIso(iso) {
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

  function parseCardDates(raw) {
    if (raw == null || String(raw).trim() === "") return null;
    try {
      var obj = JSON.parse(String(raw));
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
      var out = {};
      Object.keys(obj).forEach(function (k) {
        var v = normalizeCardDate(obj[k]);
        if (v) out[String(k)] = v;
      });
      return out;
    } catch (err) {
      return null;
    }
  }

  function cardDateOf(c, dates) {
    if (!c) return "";
    if (dates) {
      if (c.id != null && dates[String(c.id)]) return dates[String(c.id)];
      if (c.sort_order != null && dates[String(c.sort_order)]) return dates[String(c.sort_order)];
    }
    var fromUpdated = cardDateFromIso(c.updated_at);
    if (fromUpdated) return fromUpdated;
    return cardDateFromIso(new Date().toISOString());
  }

  function renderCards(cards, dates) {
    var grid = $("#news .news-grid");
    if (!grid) return;
    var frag = document.createDocumentFragment();
    cards.forEach(function (c, idx) {
      if (!c) return;
      var slide = document.createElement("div");
      slide.className = "news-slide";

      var card = document.createElement("article");
      card.className = "news-card";
      if (c.id != null) card.setAttribute("data-card-id", String(c.id));

      var meta = document.createElement("div");
      meta.className = "news-meta";
      if (c.badge) {
        var badge = document.createElement("span");
        badge.className = "news-source";
        badge.textContent = c.badge;
        meta.appendChild(badge);
      }
      var dateText = cardDateOf(c, dates, idx);
      if (dateText) {
        var dateEl = document.createElement("span");
        dateEl.className = "card-date";
        dateEl.textContent = dateText;
        meta.appendChild(dateEl);
      }
      if (meta.firstChild) card.appendChild(meta);

      var h3 = document.createElement("h3");
      h3.textContent = c.title || "";
      card.appendChild(h3);

      var p = document.createElement("p");
      p.textContent = c.description || "";
      card.appendChild(p);

      slide.appendChild(card);
      frag.appendChild(slide);
    });
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    grid.appendChild(frag);
    grid.setAttribute("data-count", String(grid.querySelectorAll(".news-slide").length));
    if (newsSlider) newsSlider.refresh();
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
    footer_address: "사업장 주소 입력",
    footer_copyright: "© 2026 래티브플랫폼."
  };

  function renderFooterBiz(map) {
    function pick(key) {
      var v = map && map[key];
      if (v != null && String(v).trim() !== "") return String(v).trim();
      return FOOTER_DEFAULTS[key];
    }
    var line = $("#footerBizLine");
    if (line) {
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
    var copy = $("#footerCopy");
    if (copy) copy.textContent = pick("footer_copyright");
  }

  /* ---------- 어드민 설정 반영: 배지·메인 문구 위치·섹션 정렬·공지 팝업 ---------- */
  function setBadgeText(id, value, hideTarget) {
    if (value == null) return;
    var el = document.getElementById(id);
    if (!el) return;
    var text = String(value).trim();
    var target = hideTarget || el;
    if (!text) { target.hidden = true; return; }
    target.hidden = false;
    el.textContent = text;
  }

  function applyHeroPos(value) {
    var allowed = ["left-top", "left-center", "left-bottom", "center-bottom"];
    var v = String(value == null ? "" : value).trim();
    if (allowed.indexOf(v) === -1) v = "left-center";
    var hero = document.getElementById("hero");
    if (hero) hero.setAttribute("data-hero-pos", v);
  }

  function applyAlignments(newsAlign, cardsAlign) {
    var news = document.getElementById("news");
    if (!news) return;
    var na = String(newsAlign == null ? "" : newsAlign).trim();
    if (["center", "left", "right"].indexOf(na) === -1) na = "center";
    var ca = String(cardsAlign == null ? "" : cardsAlign).trim();
    if (["left", "center"].indexOf(ca) === -1) ca = "left";
    news.setAttribute("data-news-align", na);
    news.setAttribute("data-cards-align", ca);
  }

  /* ---------- 어드민 설정 반영: 핵심 기능 제목·슬라이드 3종 ---------- */
  function applySolution(map) {
    if (!map) return;
    var titleEl = document.getElementById("solutionTitle");
    if (titleEl && map.solution_title != null) {
      var titleText = String(map.solution_title).trim();
      if (titleText) {
        var lines = titleText.split(/\r?\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.length) {
          while (titleEl.firstChild) titleEl.removeChild(titleEl.firstChild);
          lines.forEach(function (line, i) {
            if (i > 0) {
              var br = document.createElement("br");
              br.className = "pc-br";
              titleEl.appendChild(br);
              titleEl.appendChild(document.createTextNode(" "));
            }
            titleEl.appendChild(document.createTextNode(line));
          });
        }
      }
    }
    for (var i = 1; i <= 3; i++) {
      var slide = document.querySelector('.sol-slide[data-sol="' + i + '"]');
      if (!slide) continue;
      var t = map["sol_" + i + "_title"];
      var d = map["sol_" + i + "_desc"];
      var tags = map["sol_" + i + "_tags"];
      if (t != null && String(t).trim()) {
        var h3 = slide.querySelector("[data-sol-title]");
        if (h3) h3.textContent = String(t).trim();
      }
      if (d != null && String(d).trim()) {
        var p = slide.querySelector("[data-sol-desc]");
        if (p) p.textContent = String(d).trim();
      }
      if (tags != null) {
        var list = String(tags).split(/[,\uff0c]/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 3);
        var ul = slide.querySelector("[data-sol-tags]");
        if (ul && list.length) {
          while (ul.firstChild) ul.removeChild(ul.firstChild);
          list.forEach(function (tag) {
            var li = document.createElement("li");
            li.textContent = tag;
            ul.appendChild(li);
          });
        }
      }
    }
  }

  /* ---------- 공지 팝업: '오늘 하루 안 열기'(Asia/Seoul 날짜 기준) ---------- */
  var NOTICE_HIDE_KEY = "raetive_notice_hide_date";
  var applyOrderItems = function () {};
  var resetPurchaseAccordion = function () {};

  function seoulDateKey(date) {
    var d = date instanceof Date ? date : new Date();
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
      if (y && m && day) return y + "-" + m + "-" + day;
    } catch (err) { /* 아래 UTC+9 계산으로 대체 */ }
    var k = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return k.getUTCFullYear() + "-" + pad(k.getUTCMonth() + 1) + "-" + pad(k.getUTCDate());
  }

  function noticeHiddenToday() {
    try {
      return window.localStorage.getItem(NOTICE_HIDE_KEY) === seoulDateKey();
    } catch (err) {
      return false;
    }
  }

  function applyNotice(map) {
    var enabled = String((map && map.notice_enabled) || "").trim().toLowerCase() === "true";
    var title = String((map && map.notice_title) || "").trim();
    var body = String((map && map.notice_body) || "").trim();
    if (!enabled || (!title && !body)) return;
    if (noticeHiddenToday()) return;
    var modal = document.getElementById("modalNotice");
    if (!modal) return;
    var titleEl = document.getElementById("modalNoticeTitle");
    var bodyEl = document.getElementById("modalNoticeBody");
    if (titleEl) { titleEl.textContent = title || "공지사항"; titleEl.hidden = false; }
    if (bodyEl) { bodyEl.textContent = body; bodyEl.hidden = !body; }
    if (modal.hidden) openModal("modalNotice");
  }

  function applySettingsMap(map) {
    var has = function (k) { return Object.prototype.hasOwnProperty.call(map, k); };
    if (map.hero_title) setHeroTitle(map.hero_title);
    if (map.hero_sub) { var heroSub = $("#hero-sub"); if (heroSub) heroSub.textContent = map.hero_sub; }
    if (has("hero_badge")) setBadgeText("heroBadgeText", map.hero_badge, document.getElementById("heroBadge"));
    if (has("solution_badge")) setBadgeText("solutionBadge", map.solution_badge);
    if (has("news_badge")) setBadgeText("newsBadge", map.news_badge);
    if (has("download_badge")) setBadgeText("downloadBadge", map.download_badge);
    if (has("contact_badge")) setBadgeText("contactBadge", map.contact_badge);
    if (map.news_title) { var newsTitle = $("#news-title"); if (newsTitle) newsTitle.textContent = map.news_title; }
    if (map.news_sub) { var newsSub = $("#news-sub"); if (newsSub) newsSub.textContent = map.news_sub; }
    if (map.contact_tel) applyTel(map.contact_tel);
    if (has("kakao_url")) applyKakao(map.kakao_url);
    if (has("order_enabled")) applyOrderEnabled(map.order_enabled);
    applyHeroPos(map.hero_pos);
    applyAlignments(map.news_align, map.cards_align);
    applySolution(map);
    renderFooterBiz(map);
    applyNotice(map);
    applyOrderItems(map);
  }

  function loadContent() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey || typeof fetch !== "function") return;
    var base = String(CFG.supabaseUrl).replace(/\/$/, "") + "/rest/v1/";

    /* 카드와 발행일자(card_dates_json)를 함께 받아 한 번에 그린다 — 각각 실패해도 나머지는 반영 */
    var cardsReq = fetchJson(base + "trust_cards?select=*&is_visible=eq.true&order=sort_order.asc")
      .catch(function () { return null; });
    var settingsReq = fetchJson(base + "site_settings?select=*")
      .then(function (rows) { return Array.isArray(rows) ? rows : null; })
      .catch(function () { return null; });

    Promise.all([cardsReq, settingsReq]).then(function (res) {
      var cards = res[0];
      var rows = res[1];
      var dates = null;
      if (rows) {
        var map = {};
        rows.forEach(function (r) { if (r && r.key) map[r.key] = r.value; });
        dates = parseCardDates(map.card_dates_json);
        applySettingsMap(map);
      }
      if (Array.isArray(cards) && cards.length) renderCards(cards, dates);
    });
  }

  /* ---------- 헤더 상태 & 현재 메뉴 ---------- */
  var header = $("#siteHeader");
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
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
    updateActiveNav();
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 스크롤 등장 효과 (안전 폴백 포함) ---------- */
  function initReveal() {
    var els = $all(".reveal");
    if (!els.length) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }

    els.forEach(function (el) {
      var parent = el.parentElement;
      var idx = parent ? Array.prototype.indexOf.call(parent.children, el) : 0;
      el.style.setProperty("--reveal-delay", Math.min(Math.max(idx, 0), 5) * 70 + "ms");
    });

    function show(el) {
      if (!el.classList.contains("in")) el.classList.add("in");
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

    els.forEach(function (el) { io.observe(el); });

    function sweep() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > 0) show(el);
      });
    }

    // 초기 뷰포트 즉시 확인
    requestAnimationFrame(sweep);
    // 스크롤 실패·IO 미발화 대비 안전 폴백
    setTimeout(sweep, 900);
    setTimeout(sweep, 2500);
    window.addEventListener("scroll", sweep, { passive: true });
    window.addEventListener("resize", sweep, { passive: true });
  }

  /* ---------- 히어로 캔버스: 실시간 배차 빛줄기·노드 펄스 ---------- */
  function initHeroCanvas() {
    var canvas = $("#heroCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext ? canvas.getContext("2d") : null;
    if (!ctx) return;
    var frame = canvas.parentElement;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    var rafId = null;
    var visible = true;

    var nodes = [
      { x: 0.15, y: 0.72, r: 4.2, color: "gold" },
      { x: 0.33, y: 0.50, r: 3.2, color: "blue" },
      { x: 0.52, y: 0.44, r: 4.8, color: "gold" },
      { x: 0.69, y: 0.58, r: 3.4, color: "blue" },
      { x: 0.85, y: 0.36, r: 4.2, color: "gold" },
      { x: 0.25, y: 0.27, r: 3.0, color: "blue" },
      { x: 0.75, y: 0.22, r: 3.2, color: "gold" }
    ];
    var routes = [
      { a: 0, b: 2, c: -0.18, color: "gold", speed: 0.30, phase: 0.00 },
      { a: 2, b: 4, c: 0.16, color: "blue", speed: 0.24, phase: 0.35 },
      { a: 1, b: 3, c: 0.14, color: "gold", speed: 0.27, phase: 0.60 },
      { a: 5, b: 2, c: -0.12, color: "blue", speed: 0.22, phase: 0.12 },
      { a: 3, b: 6, c: 0.12, color: "gold", speed: 0.26, phase: 0.78 },
      { a: 0, b: 1, c: 0.10, color: "blue", speed: 0.33, phase: 0.48 }
    ];
    var PALETTE = {
      gold: { line: "253,211,77", glow: "245,158,11" },
      blue: { line: "125,211,252", glow: "56,189,248" }
    };

    function resize() {
      var rect = frame.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) draw(0);
    }

    function pointOf(route, t) {
      var a = nodes[route.a], b = nodes[route.b];
      var x0 = a.x * W, y0 = a.y * H, x2 = b.x * W, y2 = b.y * H;
      var mx = (x0 + x2) / 2, my = (y0 + y2) / 2;
      var dx = x2 - x0, dy = y2 - y0;
      var cx = mx - dy * route.c, cy = my + dx * route.c;
      var u = 1 - t;
      return {
        x: u * u * x0 + 2 * u * t * cx + t * t * x2,
        y: u * u * y0 + 2 * u * t * cy + t * t * y2
      };
    }

    function draw(now) {
      var t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      routes.forEach(function (r) {
        var pal = PALETTE[r.color];
        var head = (t * r.speed + r.phase) % 1;
        var steps = 16;
        var span = 0.16;
        for (var i = 0; i < steps; i++) {
          var t1 = head - (i / steps) * span;
          var t0 = head - ((i + 1) / steps) * span;
          if (t1 <= 0) continue;
          if (t0 < 0) t0 = 0;
          var p0 = pointOf(r, t0);
          var p1 = pointOf(r, t1);
          var alpha = (1 - i / steps) * 0.55;
          ctx.strokeStyle = "rgba(" + pal.line + "," + alpha.toFixed(3) + ")";
          ctx.lineWidth = Math.max(1, 3.4 - i * 0.12);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        var hp = pointOf(r, head);
        var headGrad = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, 19);
        headGrad.addColorStop(0, "rgba(" + pal.line + ",0.95)");
        headGrad.addColorStop(0.4, "rgba(" + pal.glow + ",0.45)");
        headGrad.addColorStop(1, "rgba(" + pal.glow + ",0)");
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 19, 0, Math.PI * 2);
        ctx.fill();
      });

      nodes.forEach(function (n, i) {
        var pal = PALETTE[n.color];
        var cx = n.x * W, cy = n.y * H;
        var phase = (t * 0.55 + i * 0.23) % 1;
        var ringR = n.r + phase * 28;
        ctx.strokeStyle = "rgba(" + pal.line + "," + ((1 - phase) * 0.55).toFixed(3) + ")";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, n.r * 5.4);
        halo.addColorStop(0, "rgba(" + pal.glow + ",0.5)");
        halo.addColorStop(1, "rgba(" + pal.glow + ",0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, n.r * 5.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(" + pal.line + ",0.95)";
        ctx.beginPath();
        ctx.arc(cx, cy, n.r * 0.7, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalCompositeOperation = "source-over";
    }

    function loop(ts) {
      if (!visible) { rafId = null; return; }
      draw(ts || performance.now());
      rafId = requestAnimationFrame(loop);
    }
    function start() {
      if (reduce || !visible || rafId != null) return;
      rafId = requestAnimationFrame(loop);
    }
    function stop() {
      if (rafId != null) { cancelAnimationFrame(rafId); rafId = null; }
    }

    resize();
    if (!reduce) {
      if ("IntersectionObserver" in window) {
        var vio = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            visible = entry.isIntersecting;
            if (visible) start(); else stop();
          });
        }, { threshold: 0.01 });
        vio.observe(frame);
      }
      start();
    }

    if (typeof ResizeObserver !== "undefined") {
      var ro = new ResizeObserver(function () { resize(); if (reduce) draw(0); });
      ro.observe(frame);
    } else {
      window.addEventListener("resize", function () { resize(); if (reduce) draw(0); }, { passive: true });
    }
  }

  /* ---------- 히어로 배경 영상: 자동재생 보정 + 음소거 토글 ---------- */
  function initHeroVideo() {
    var video = $("#heroVideo");
    var btn = $("#heroSoundBtn");
    if (!video) return;

    // muted + playsinline으로 자동재생 시도(브라우저 정책으로 막히면 포스터가 그대로 보임)
    if (video.paused && typeof video.play === "function") {
      var playTry = video.play();
      if (playTry && typeof playTry.catch === "function") playTry.catch(function () {});
    }

    if (!btn) return;
    var icon = btn.querySelector(".hero-sound-icon");

    function sync() {
      var muted = !!(video.muted || video.volume === 0);
      btn.classList.toggle("is-on", !muted);
      btn.setAttribute("aria-pressed", muted ? "false" : "true");
      btn.setAttribute("aria-label", muted ? "히어로 영상 소리 켜기" : "히어로 영상 소리 끄기");
      if (icon) icon.textContent = muted ? "🔇" : "🔊";
    }

    btn.addEventListener("click", function () {
      var nextMuted = !video.muted;
      video.muted = nextMuted;
      if (!nextMuted) {
        try { if (video.volume === 0) video.volume = 1; } catch (err) {}
        if (video.paused && typeof video.play === "function") {
          var pr = video.play();
          if (pr && typeof pr.catch === "function") pr.catch(function () {});
        }
      }
      sync();
    });

    video.addEventListener("volumechange", sync);
    sync();
  }

  /* ---------- 공통 터치 스와이프 ---------- */
  function attachSwipe(viewport, track, opts) {
    var dragging = false, horizontal = false, startX = 0, startY = 0, dx = 0;

    viewport.addEventListener("touchstart", function (e) {
      if (!opts.enabled() || e.touches.length !== 1) return;
      dragging = true;
      horizontal = false;
      dx = 0;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      if (opts.onDragStart) opts.onDragStart();
      track.style.transition = "none";
    }, { passive: true });

    viewport.addEventListener("touchmove", function (e) {
      if (!dragging || e.touches.length !== 1) return;
      var mx = e.touches[0].clientX - startX;
      var my = e.touches[0].clientY - startY;
      if (!horizontal) {
        if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2) {
          horizontal = true;
        } else if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) {
          dragging = false;
          track.style.transition = "";
          return;
        } else {
          return;
        }
      }
      if (e.cancelable) e.preventDefault();
      dx = mx;
      var w = viewport.clientWidth || 1;
      var pct = (dx / w) * 100;
      var base = -opts.getIndex() * 100;
      track.style.transform = "translate3d(" + (base + pct) + "%, 0, 0)";
    }, { passive: false });

    function finish() {
      if (!dragging) return;
      dragging = false;
      track.style.transition = "";
      if (horizontal) {
        var threshold = Math.max(40, Math.min(80, (viewport.clientWidth || 320) * 0.16));
        var step = 0;
        if (dx <= -threshold) step = 1;
        else if (dx >= threshold) step = -1;
        opts.onChange(step);
        horizontal = false;
      } else {
        opts.onChange(0);
      }
      if (opts.onDragEnd) opts.onDragEnd();
    }
    viewport.addEventListener("touchend", finish, { passive: true });
    viewport.addEventListener("touchcancel", function () {
      if (!dragging) return;
      dragging = false;
      horizontal = false;
      track.style.transition = "";
      opts.onChange(0);
      if (opts.onDragEnd) opts.onDragEnd();
    }, { passive: true });
  }

  /* ---------- 핵심 서비스 슬라이더 ---------- */
  function initSolutionSlider() {
    var root = $("#solSlider");
    if (!root) return;
    var viewport = $(".sol-viewport", root);
    var track = $(".sol-track", root);
    if (!viewport || !track) return;
    var slides = $all(".sol-slide", track);
    var tabs = $all(".sol-tab");
    var dots = $all(".sol-dot");
    var prevBtn = $(".sol-prev", root);
    var nextBtn = $(".sol-next", root);
    var count = slides.length;
    if (!count) return;

    var index = 0;
    var autoMs = parseInt(root.getAttribute("data-autoplay"), 10);
    if (isNaN(autoMs)) autoMs = 5000;
    var timer = null;
    var hovering = false;

    function setIndex(i, animate) {
      index = ((i % count) + count) % count;
      if (animate === false) track.style.transition = "none";
      track.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
      if (animate === false) {
        void track.offsetWidth;
        track.style.transition = "";
      }
      root.setAttribute("data-index", String(index));
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === index); });
      tabs.forEach(function (t) {
        var on = parseInt(t.getAttribute("data-slide"), 10) === index;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      dots.forEach(function (d) {
        var on = parseInt(d.getAttribute("data-slide"), 10) === index;
        d.classList.toggle("is-active", on);
        if (on) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
    }

    function clearTimer() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    function restartTimer() {
      clearTimer();
      if (autoMs > 0 && !hovering && !document.hidden) {
        timer = setInterval(function () { setIndex(index + 1); }, autoMs);
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        setIndex(parseInt(tab.getAttribute("data-slide"), 10) || 0);
        restartTimer();
      });
    });
    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        setIndex(parseInt(dot.getAttribute("data-slide"), 10) || 0);
        restartTimer();
      });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { setIndex(index - 1); restartTimer(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { setIndex(index + 1); restartTimer(); });

    root.addEventListener("mouseenter", function () { hovering = true; clearTimer(); });
    root.addEventListener("mouseleave", function () { hovering = false; restartTimer(); });
    root.addEventListener("focusin", function () { hovering = true; clearTimer(); });
    root.addEventListener("focusout", function () { hovering = false; restartTimer(); });

    attachSwipe(viewport, track, {
      enabled: function () { return count > 1; },
      getIndex: function () { return index; },
      onChange: function (step) { setIndex(index + step); },
      onDragStart: function () { clearTimer(); },
      onDragEnd: function () { restartTimer(); }
    });

    // 키보드 좌우 이동
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { setIndex(index - 1); restartTimer(); }
      else if (e.key === "ArrowRight") { setIndex(index + 1); restartTimer(); }
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearTimer();
      else restartTimer();
    });

    setIndex(0, false);
    restartTimer();
  }

  /* ---------- 소식(플랫폼 기준) 슬라이드 — PC·모바일 공통 좌우 1장씩 ---------- */
  function createNewsSlider() {
    var root = $("#newsSlider");
    if (!root) return null;
    var track = $("#newsTrack");
    var viewport = $(".news-viewport", root);
    var dotsWrap = $("#newsDots");
    var prevBtn = $(".news-prev", root);
    var nextBtn = $(".news-next", root);
    if (!track || !viewport) return null;

    var index = 0;
    var count = 0;
    var dots = [];

    function getSlides() { return $all(".news-slide", track); }

    function syncCount() {
      count = getSlides().length;
      track.setAttribute("data-count", String(count));
      root.classList.toggle("is-single", count <= 1);
      if (count < 1) index = 0;
      else if (index >= count) index = count - 1;
    }

    function rebuildDots() {
      syncCount();
      if (!dotsWrap) { dots = []; return; }
      while (dotsWrap.firstChild) dotsWrap.removeChild(dotsWrap.firstChild);
      dots = [];
      getSlides().forEach(function (_, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "news-dot" + (i === index ? " is-active" : "");
        b.setAttribute("data-slide", String(i));
        b.setAttribute("aria-label", (i + 1) + "번 기준 카드");
        if (i === index) b.setAttribute("aria-current", "true");
        b.addEventListener("click", function () { go(i); });
        dotsWrap.appendChild(b);
        dots.push(b);
      });
    }

    function apply(animate) {
      if (count > 0) index = ((index % count) + count) % count;
      if (animate === false) track.style.transition = "none";
      track.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
      if (animate === false) {
        void track.offsetWidth;
        track.style.transition = "";
      }
      root.setAttribute("data-index", String(index));
      getSlides().forEach(function (s, k) { s.classList.toggle("is-active", k === index); });
      dots.forEach(function (d, k) {
        var on = k === index;
        d.classList.toggle("is-active", on);
        if (on) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
    }

    function go(i, animate) {
      if (count < 1) return;
      index = ((i % count) + count) % count;
      apply(animate);
    }

    if (prevBtn) prevBtn.addEventListener("click", function () { go(index - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { go(index + 1); });

    attachSwipe(viewport, track, {
      enabled: function () { return count > 1; },
      getIndex: function () { return index; },
      onChange: function (step) { go(index + step); }
    });

    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === "ArrowRight") go(index + 1);
    });

    rebuildDots();
    apply(false);

    return {
      refresh: function () { rebuildDots(); apply(true); },
      go: go
    };
  }

  /* ---------- 모달 (겹쳐 열리면 나중에 연 모달이 위) ---------- */
  var focusStack = [];
  function topOpenModal() {
    var open = $all(".modal").filter(function (m) { return !m.hidden; });
    return open.length ? open[open.length - 1] : null;
  }
  function openModal(id) {
    var modal = document.getElementById(id);
    if (!modal || !modal.hidden) return;
    focusStack.push(document.activeElement);
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    if (id === "modalPurchase" && typeof resetPurchaseAccordion === "function") resetPurchaseAccordion();
    var closeBtn = $(".modal-close", modal);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    var prev = focusStack.pop();
    if (!$all(".modal").some(function (m) { return !m.hidden; })) {
      document.body.classList.remove("no-scroll");
    }
    if (prev && typeof prev.focus === "function" && document.contains(prev)) {
      prev.focus({ preventScroll: true });
    }
  }

  /* 공지 팝업 [오늘 하루 안 열기] */
  var noticeHideBtn = document.getElementById("noticeHideToday");
  if (noticeHideBtn) {
    noticeHideBtn.addEventListener("click", function () {
      try { window.localStorage.setItem(NOTICE_HIDE_KEY, seoulDateKey()); } catch (err) {}
      var noticeModal = document.getElementById("modalNotice");
      if (noticeModal) closeModal(noticeModal);
    });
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
      var open = topOpenModal();
      if (open) closeModal(open);
      return;
    }
    if (e.key === "Tab") {
      var current = topOpenModal();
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

  /* ---------- 상단 '구매' 메뉴 노출(어드민 order_enabled) ---------- */
  function applyOrderEnabled(raw) {
    var btn = document.getElementById("navBuyBtn");
    if (!btn) return;
    /* 'false'일 때만 숨김, 기본('true'·값 없음)은 노출 */
    btn.hidden = String(raw == null ? "" : raw).trim().toLowerCase() === "false";
  }

  /* ---------- 구매·결제 모달 주문 (프로그램 · 물품 구매) ---------- */
  var ORDER_DEFAULT_ITEMS = [
    { name: "카드단말기", price: 37600, unit: "1대", max_qty: 99, visible: true },
    { name: "조끼 유니폼", price: 35700, unit: "1벌", max_qty: 99, visible: true }
  ];
  var orderItems = ORDER_DEFAULT_ITEMS.slice();
  var featureItems = [];
  var featureEnabled = false;
  var visibleOrderItems = [];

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

  function formatWon(n) {
    return Number(n).toLocaleString("ko-KR") + "원";
  }

  /* 단위 표기(1대 → 대, 1벌 → 벌), 단위가 긴 설명이면 개 */
  function orderUnitWord(item) {
    var u = String((item && item.unit) || "").replace(/^\s*\d+\s*/, "").trim();
    if (u && u.length <= 2) return u;
    return "개";
  }

  var orderForm = $("#orderForm");
  if (orderForm) {
    var orderOptionsEl = $("#orderOptions");
    var orderTotalLines = $("#orderTotalLines");
    var orderTotalAmount = $("#orderTotalAmount");
    var orderName = $("#orderName");
    var orderPhone = $("#orderPhone");
    var orderConsent = $("#orderConsent");
    var orderError = $("#orderError");
    var orderSms = $("#orderSms");

    /* 주문하기 버튼 아래 추가 기능 품목 (기본 접힘 · 어드민 feature_enabled ON + 노출 품목 1개 이상일 때만 표시) */
    var featureItemsBox = $("#featureItemsBox");
    var featureItemsToggle = $("#featureItemsToggle");
    var featureItemsPanel = $("#featureItemsPanel");
    var featureOptionsEl = $("#featureOptions");
    var featureOpen = false;

    function applyFeatureOpen() {
      if (featureItemsToggle) featureItemsToggle.setAttribute("aria-expanded", featureOpen ? "true" : "false");
      if (featureItemsPanel) featureItemsPanel.hidden = !featureOpen;
      if (featureItemsBox) featureItemsBox.classList.toggle("is-open", featureOpen);
    }

    resetPurchaseAccordion = function () {
      featureOpen = false;
      applyFeatureOpen();
    };

    if (featureItemsToggle) {
      featureItemsToggle.addEventListener("click", function () {
        featureOpen = !featureOpen;
        applyFeatureOpen();
      });
    }

    /* 품목별 수량 (visibleOrderItems와 같은 순서, 기본 0개) */
    var orderCart = [];

    function cartQty(idx) {
      var v = parseInt(orderCart[idx], 10);
      if (isNaN(v) || v < 0) v = 0;
      var item = visibleOrderItems[idx];
      var max = item ? Math.max(1, item.max_qty || 99) : 99;
      if (v > max) v = max;
      return v;
    }

    function itemSubtotalText(item, qty) {
      if (!item || !(qty > 0)) return "0원";
      if (!(item.price > 0)) return "별도 협의 (" + qty + orderUnitWord(item) + ")";
      return formatWon(item.price) + " × " + qty + " = " + formatWon(item.price * qty);
    }

    function buildOrderItemRow(item, idx) {
      var row = document.createElement("div");
      row.className = "order-item";
      row.setAttribute("data-index", String(idx));
      row.setAttribute("data-name", item.name);
      row.setAttribute("data-price", String(item.price));
      row.setAttribute("data-unit", item.unit);
      row.setAttribute("data-max-qty", String(item.max_qty));

      var info = document.createElement("div");
      info.className = "order-item-info";
      var nm = document.createElement("span");
      nm.className = "order-opt-name";
      nm.textContent = item.name;
      var pr = document.createElement("span");
      pr.className = "order-opt-price" + (item.price > 0 ? "" : " is-consult");
      pr.textContent = item.price > 0 ? formatWon(item.price) : "별도 협의";
      var sub = document.createElement("span");
      sub.className = "order-opt-sub";
      var policy = item.max_qty <= 1 ? "수량 고정" : "최대 " + item.max_qty + "개";
      sub.textContent = (item.unit ? item.unit + " · " : "") + policy;
      info.appendChild(nm);
      info.appendChild(pr);
      info.appendChild(sub);

      var ctrl = document.createElement("div");
      ctrl.className = "order-item-ctrl";
      var qty = document.createElement("div");
      qty.className = "qty-control";
      qty.setAttribute("role", "group");
      qty.setAttribute("aria-label", item.name + " 수량");

      var minus = document.createElement("button");
      minus.type = "button";
      minus.className = "qty-btn";
      minus.setAttribute("data-qty", "minus");
      minus.setAttribute("aria-label", item.name + " 수량 줄이기");
      minus.textContent = "−";

      var input = document.createElement("input");
      input.className = "qty-input";
      input.setAttribute("data-qty", "input");
      input.type = "number";
      input.setAttribute("inputmode", "numeric");
      input.min = "0";
      input.max = String(Math.max(1, item.max_qty || 99));
      input.step = "1";
      input.value = "0";
      input.setAttribute("aria-label", item.name + " 수량");

      var plus = document.createElement("button");
      plus.type = "button";
      plus.className = "qty-btn";
      plus.setAttribute("data-qty", "plus");
      plus.setAttribute("aria-label", item.name + " 수량 늘리기");
      plus.textContent = "+";

      qty.appendChild(minus);
      qty.appendChild(input);
      qty.appendChild(plus);
      ctrl.appendChild(qty);

      var subtotal = document.createElement("span");
      subtotal.className = "order-item-subtotal";
      subtotal.setAttribute("data-subtotal", "1");
      subtotal.textContent = "0원";

      row.appendChild(info);
      row.appendChild(ctrl);
      row.appendChild(subtotal);
      return row;
    }

    function updateOrderRow(idx, keepInputValue) {
      if (!orderForm) return;
      var item = visibleOrderItems[idx];
      var row = orderForm.querySelector('.order-item[data-index="' + idx + '"]');
      if (!item || !row) return;
      var max = Math.max(1, item.max_qty || 99);
      var qty = cartQty(idx);
      orderCart[idx] = qty;
      var input = row.querySelector('[data-qty="input"]');
      var minus = row.querySelector('[data-qty="minus"]');
      var plus = row.querySelector('[data-qty="plus"]');
      var subtotal = row.querySelector("[data-subtotal]");
      if (input) {
        input.readOnly = max <= 1;
        if (!keepInputValue) input.value = String(qty);
        else if (String(qty) !== input.value && qty >= max) input.value = String(qty);
      }
      if (minus) minus.disabled = qty <= 0;
      if (plus) plus.disabled = qty >= max;
      row.classList.toggle("is-active", qty > 0);
      if (subtotal) subtotal.textContent = itemSubtotalText(item, qty);
    }

    function updateOrderTotal() {
      var lines = [];
      var pricedTotal = 0;
      var totalQty = 0;
      var hasConsult = false;
      visibleOrderItems.forEach(function (item, idx) {
        var qty = cartQty(idx);
        if (!(qty > 0)) return;
        totalQty += qty;
        var right;
        if (item.price > 0) {
          var sub = item.price * qty;
          pricedTotal += sub;
          right = formatWon(sub);
        } else {
          hasConsult = true;
          right = "별도 협의";
        }
        lines.push({ left: item.name + " × " + qty + orderUnitWord(item), right: right });
      });
      if (orderTotalLines) {
        while (orderTotalLines.firstChild) orderTotalLines.removeChild(orderTotalLines.firstChild);
        if (!lines.length) {
          var empty = document.createElement("span");
          empty.className = "order-total-empty";
          empty.textContent = "선택한 물품이 없습니다.";
          orderTotalLines.appendChild(empty);
        } else {
          lines.forEach(function (ln) {
            var row = document.createElement("div");
            row.className = "order-total-line";
            var l = document.createElement("span");
            l.textContent = ln.left;
            var r = document.createElement("b");
            r.textContent = ln.right;
            row.appendChild(l);
            row.appendChild(r);
            orderTotalLines.appendChild(row);
          });
        }
      }
      if (orderTotalAmount) {
        var amountText;
        if (!lines.length) amountText = "= 총 0원";
        else if (hasConsult && pricedTotal > 0) amountText = "= 총 " + formatWon(pricedTotal) + " + 별도 협의";
        else if (hasConsult) amountText = "= 별도 협의";
        else amountText = "= 총 " + formatWon(pricedTotal);
        orderTotalAmount.textContent = amountText;
      }
      return { lines: lines, totalQty: totalQty, pricedTotal: pricedTotal, hasConsult: hasConsult };
    }

    function refreshOrderBox() {
      visibleOrderItems.forEach(function (_, idx) { updateOrderRow(idx); });
      updateOrderTotal();
    }

    function renderOrderOptions() {
      if (!orderOptionsEl) return;
      var shown = orderItems.filter(function (it) { return it && it.visible !== false; });
      if (!shown.length) shown = ORDER_DEFAULT_ITEMS.slice();
      var feats = featureEnabled
        ? featureItems.filter(function (it) { return it && it.visible !== false; })
        : [];
      var combined = [];
      var kinds = [];
      shown.forEach(function (it) { combined.push(it); kinds.push("main"); });
      feats.forEach(function (it) { combined.push(it); kinds.push("feature"); });
      var prevCart = orderCart.slice();
      visibleOrderItems = combined;
      orderCart = combined.map(function (_, i) {
        var v = parseInt(prevCart[i], 10);
        return isNaN(v) || v < 0 ? 0 : v;
      });
      while (orderOptionsEl.firstChild) orderOptionsEl.removeChild(orderOptionsEl.firstChild);
      if (featureOptionsEl) {
        while (featureOptionsEl.firstChild) featureOptionsEl.removeChild(featureOptionsEl.firstChild);
      }
      combined.forEach(function (it, idx) {
        var row = buildOrderItemRow(it, idx);
        row.setAttribute("data-kind", kinds[idx]);
        if (kinds[idx] === "feature" && featureOptionsEl) featureOptionsEl.appendChild(row);
        else orderOptionsEl.appendChild(row);
      });
      var showFeature = featureEnabled && feats.length > 0 && !!featureItemsBox;
      if (featureItemsBox) {
        featureItemsBox.hidden = !showFeature;
        if (!showFeature) featureOpen = false;
        applyFeatureOpen();
      }
      refreshOrderBox();
    }

    function selectedOrderLines() {
      var out = [];
      visibleOrderItems.forEach(function (item, idx) {
        var qty = cartQty(idx);
        if (!(qty > 0)) return;
        out.push({
          item: item,
          qty: qty,
          word: orderUnitWord(item),
          subtotal: item.price > 0 ? item.price * qty : null
        });
      });
      return out;
    }

    /* 일반 물품(#orderOptions)과 기능 품목(#featureOptions) 모두 폼 안에서 같은 수량 조절을 쓴다 */
    if (orderOptionsEl) {
      orderForm.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest(".qty-btn") : null;
        if (!btn || !orderForm.contains(btn)) return;
        var row = btn.closest(".order-item");
        if (!row) return;
        var idx = parseInt(row.getAttribute("data-index"), 10);
        if (isNaN(idx) || !visibleOrderItems[idx]) return;
        var item = visibleOrderItems[idx];
        var max = Math.max(1, item.max_qty || 99);
        var qty = cartQty(idx);
        if (btn.getAttribute("data-qty") === "plus") qty = Math.min(max, qty + 1);
        else qty = Math.max(0, qty - 1);
        orderCart[idx] = qty;
        updateOrderRow(idx);
        updateOrderTotal();
        if (orderError && !orderError.hidden) orderError.hidden = true;
      });
      orderForm.addEventListener("input", function (e) {
        var el = e.target;
        if (!el || el.getAttribute("data-qty") !== "input") return;
        var row = el.closest(".order-item");
        if (!row) return;
        var idx = parseInt(row.getAttribute("data-index"), 10);
        if (isNaN(idx) || !visibleOrderItems[idx]) return;
        var max = Math.max(1, visibleOrderItems[idx].max_qty || 99);
        var digits = String(el.value).replace(/[^0-9]/g, "");
        var v = digits ? parseInt(digits, 10) : 0;
        if (isNaN(v) || v < 0) v = 0;
        if (v > max) v = max;
        orderCart[idx] = v;
        updateOrderRow(idx, true);
        updateOrderTotal();
        if (orderError && !orderError.hidden) orderError.hidden = true;
      });
      orderForm.addEventListener("focusout", function (e) {
        var el = e.target;
        if (!el || el.getAttribute("data-qty") !== "input") return;
        var row = el.closest(".order-item");
        if (!row) return;
        var idx = parseInt(row.getAttribute("data-index"), 10);
        if (isNaN(idx)) return;
        updateOrderRow(idx);
        updateOrderTotal();
      });
      orderForm.addEventListener("keydown", function (e) {
        var el = e.target;
        if (el && el.getAttribute("data-qty") === "input" && (e.key === "ArrowUp" || e.key === "ArrowDown")) e.preventDefault();
      });
    }

    var orderShowError = function (msg, field) {
      orderError.textContent = msg;
      orderError.hidden = false;
      if (field && typeof field.focus === "function") field.focus();
    };
    [orderName, orderPhone].forEach(function (el) {
      el.addEventListener("input", function () {
        el.classList.remove("invalid");
        orderError.hidden = true;
      });
    });
    orderConsent.addEventListener("change", function () { orderError.hidden = true; });

    orderForm.addEventListener("submit", function (e) {
      e.preventDefault();
      orderError.hidden = true;
      orderName.classList.remove("invalid");
      orderPhone.classList.remove("invalid");
      refreshOrderBox();
      var sel = selectedOrderLines();
      if (!sel.length) { orderShowError("구매할 물품의 수량을 1개 이상 선택해 주세요."); return; }
      if (!orderName.value.trim()) { orderName.classList.add("invalid"); orderShowError("이름 또는 상호를 입력해 주세요.", orderName); return; }
      if (!orderPhone.value.trim()) { orderPhone.classList.add("invalid"); orderShowError("연락처를 입력해 주세요.", orderPhone); return; }
      if (!/^[0-9+\-\s()]{8,20}$/.test(orderPhone.value.trim())) { orderPhone.classList.add("invalid"); orderShowError("연락처를 숫자로 정확히 입력해 주세요.", orderPhone); return; }
      if (!orderConsent.checked) { orderShowError("이용약관 및 환불규정에 동의해 주세요.", orderConsent); return; }

      var totalQty = 0;
      var pricedTotal = 0;
      var hasConsult = false;
      var productParts = [];
      sel.forEach(function (s) {
        totalQty += s.qty;
        var subText;
        if (s.subtotal == null) { hasConsult = true; subText = "별도 협의"; }
        else { pricedTotal += s.subtotal; subText = formatWon(s.subtotal); }
        productParts.push(s.item.name + " × " + s.qty + s.word + " (" + subText + ")");
      });
      var totalText;
      if (hasConsult && pricedTotal > 0) totalText = formatWon(pricedTotal) + " + 별도 협의";
      else if (hasConsult) totalText = "별도 협의";
      else totalText = formatWon(pricedTotal);

      var nm = orderName.value.trim();
      var ph = orderPhone.value.trim();
      var sumProduct = $("#orderSummaryProduct");
      var sumQty = $("#orderSummaryQty");
      var sumTotal = $("#orderSummaryTotal");
      var sumName = $("#orderSummaryName");
      var sumPhone = $("#orderSummaryPhone");
      var productText = productParts.join(", ");
      if (sumProduct) sumProduct.textContent = productText;
      if (sumQty) sumQty.textContent = "총 " + totalQty + "개";
      if (sumTotal) sumTotal.textContent = totalText;
      if (sumName) sumName.textContent = nm;
      if (sumPhone) sumPhone.textContent = ph;
      var orderText = "[래티브플랫폼 주문·결제 신청]\n" +
        "· 선택 물품: " + productText + "\n" +
        "· 총 수량: " + totalQty + "개\n" +
        "· 총 금액: " + totalText + "\n" +
        "· 이름/상호: " + nm + "\n" +
        "· 연락처: " + ph;
      if (orderSms) orderSms.href = SMS_LINK + "?body=" + encodeURIComponent(orderText);
      openModal("modalOrder");
    });

    /* 어드민 site_settings 반영: order_items_json · feature_enabled · feature_items_json */
    applyOrderItems = function (map) {
      if (!map) return;
      var changed = false;
      if (map.order_items_json != null) {
        var parsed;
        try { parsed = JSON.parse(String(map.order_items_json)); } catch (err) { parsed = null; }
        if (Array.isArray(parsed)) {
          var list = parsed.map(normalizeOrderItem).filter(function (x) { return !!x; });
          if (list.length) {
            orderItems = list;
            orderCart = [];
            changed = true;
          }
        }
      }
      if (Object.prototype.hasOwnProperty.call(map, "feature_enabled")) {
        featureEnabled = String(map.feature_enabled == null ? "" : map.feature_enabled).trim().toLowerCase() === "true";
        changed = true;
      }
      if (map.feature_items_json != null && String(map.feature_items_json).trim() !== "") {
        var fParsed;
        try { fParsed = JSON.parse(String(map.feature_items_json)); } catch (err2) { fParsed = null; }
        if (Array.isArray(fParsed)) {
          featureItems = fParsed.map(normalizeOrderItem).filter(function (x) { return !!x; });
          changed = true;
        }
      }
      if (changed) renderOrderOptions();
    };

    renderOrderOptions();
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
      target.scrollIntoView({ behavior: "auto", block: "start" });
      try { history.replaceState(null, "", href); } catch (err) {}
    });
  });

  /* ---------- 초기화 ---------- */
  initReveal();
  initHeroCanvas();
  initHeroVideo();
  initSolutionSlider();
  newsSlider = createNewsSlider();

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
