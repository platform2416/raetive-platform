/* =========================================================
   래티브플랫폼 — 인터랙션
   · 히어로 배경 영상(스토리 무한 반복·음소거 토글) · 숫자 카운트업
   · 역할별 좌우 슬라이더(탭·화살표·점·스와이프·자동전환)
   · 소식 슬라이드(모바일) · 스크롤 리빌(폴백 포함)
   · 모달(이용약관·개인정보처리방침·환불 규정)
   · 문의 폼(제출 즉시 접수·Supabase 저장·메일 알림) · 스크롤 내비게이션
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.RAETIVE_CONFIG || {};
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
    CFG.tel = pretty;
    CFG.telLink = "tel:" + digits;
    $all("[data-tel-text]").forEach(function (el) { el.textContent = pretty; });
    $all("[data-tel-link]").forEach(function (el) { el.setAttribute("href", "tel:" + digits); });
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

  /* ---------- 프로그램 다운로드 링크 6종 반영 ---------- */
  var DL_SETTING_KEYS = ["dl_admin_pc", "dl_admin_mobile", "dl_store_pc", "dl_store_mobile", "dl_rider_android", "dl_rider_ios"];
  function applyDownloadLinks(map) {
    if (!map) return;
    DL_SETTING_KEYS.forEach(function (key) {
      /* DB에 키 자체가 없으면 HTML 기본 href 유지 */
      if (!Object.prototype.hasOwnProperty.call(map, key)) return;
      var btns = $all('[data-dl-setting="' + key + '"]');
      if (!btns.length) return;
      var val = String(map[key] == null ? "" : map[key]).trim();
      /* 빈 문자열로 저장되면 해당 버튼 숨김 */
      if (!val) {
        btns.forEach(function (el) { el.hidden = true; });
        return;
      }
      /* http(s) 주소만 허용, 주소에 스킴이 없으면 https://를 붙임 */
      if (!/^https?:\/\//i.test(val)) {
        if (!/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(val)) return;
        val = "https://" + val;
      }
      btns.forEach(function (el) {
        el.hidden = false;
        el.setAttribute("href", val);
      });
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
    var news = document.getElementById("news");
    if (news) news.hidden = false;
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

      /* 버튼 문구(cta_label)가 있을 때만 카드 하단에 문의 섹션 이동 버튼을 렌더한다 */
      var ctaText = c.cta_label == null ? "" : String(c.cta_label).trim();
      if (ctaText) {
        var cta = document.createElement("a");
        cta.className = "news-cta";
        cta.setAttribute("href", "#contact");
        cta.textContent = ctaText;
        card.appendChild(cta);
      }

      slide.appendChild(card);
      frag.appendChild(slide);
    });
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    grid.appendChild(frag);
    grid.setAttribute("data-count", String(grid.querySelectorAll(".news-slide").length));
    if (newsSlider) newsSlider.refresh();
  }

  /* 노출 카드 0건(성공 응답이 빈 배열)일 때 정적 기본 카드 3장과 점·화살표를 지우고 섹션을 숨긴다 */
  function hideNewsSection() {
    var news = document.getElementById("news");
    var grid = $("#news .news-grid");
    if (grid) {
      while (grid.firstChild) grid.removeChild(grid.firstChild);
      grid.setAttribute("data-count", "0");
    }
    var dotsWrap = document.getElementById("newsDots");
    if (dotsWrap) while (dotsWrap.firstChild) dotsWrap.removeChild(dotsWrap.firstChild);
    var slider = document.getElementById("newsSlider");
    if (slider) slider.classList.add("is-single");
    if (news) news.hidden = true;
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
    footer_copyright: "© 2026 래티브플랫폼.",
    footer_depts_json: "[]"
  };

  /* ---------- 부서별 담당자 연락처(footer_depts_json) ---------- */
  function parseFooterDepts(raw) {
    if (raw == null) return [];
    var parsed = raw;
    if (typeof raw === "string") {
      if (raw.trim() === "") return [];
      try { parsed = JSON.parse(raw); } catch (err) { return []; }
    }
    if (!Array.isArray(parsed)) return [];
    var out = [];
    parsed.forEach(function (d) {
      if (!d || typeof d !== "object") return;
      var dept = String(d.dept == null ? "" : d.dept).trim();
      var name = String(d.name == null ? "" : d.name).trim();
      var tel = String(d.tel == null ? "" : d.tel).trim();
      if (!dept && !name && !tel) return;
      out.push({ dept: dept, name: name, tel: tel });
    });
    return out;
  }

  function renderFooterDepts(map) {
    var box = $("#footerDeptsLine");
    if (!box) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    var list = parseFooterDepts(map && map.footer_depts_json);
    if (!list.length) {
      box.hidden = true;
      return;
    }
    list.forEach(function (d) {
      var item = document.createElement("span");
      item.className = "footer-dept";
      if (d.dept) {
        var role = document.createElement("span");
        role.className = "footer-dept-role";
        role.textContent = d.dept;
        item.appendChild(role);
      }
      if (d.dept && d.name) item.appendChild(document.createTextNode(" · "));
      if (d.name) {
        var nm = document.createElement("span");
        nm.className = "footer-dept-name";
        nm.textContent = d.name;
        item.appendChild(nm);
      }
      if (d.tel) {
        if (d.dept || d.name) item.appendChild(document.createTextNode(" "));
        var digits = d.tel.replace(/[^0-9+]/g, "");
        if (digits) {
          var a = document.createElement("a");
          a.href = "tel:" + digits;
          a.textContent = d.tel;
          item.appendChild(a);
        } else {
          var telText = document.createElement("span");
          telText.className = "footer-dept-tel";
          telText.textContent = d.tel;
          item.appendChild(telText);
        }
      }
      box.appendChild(item);
    });
    box.hidden = false;
  }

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
        /* 사업자등록번호 뒤에 과세 유형(간이과세자)을 항상 표시 — PG·카드사 입점 심사 표기 */
        if (it[0] === "사업자등록번호") {
          line.appendChild(document.createTextNode(" "));
          var vatType = document.createElement("span");
          vatType.className = "biz-tax-type";
          vatType.textContent = "(간이과세자)";
          line.appendChild(vatType);
        }
      });
    }
    var copy = $("#footerCopy");
    if (copy) {
      var copyText = pick("footer_copyright");
      copy.textContent = "";
      /* 맨 아래 '©' 글자는 어드민으로 가는 숨은 바로가기 */
      if (copyText.charAt(0) === "©") {
        var secret = document.createElement("a");
        secret.className = "footer-secret-link";
        secret.href = "admin/";
        secret.setAttribute("aria-label", "관리자 페이지");
        secret.textContent = "©";
        copy.appendChild(secret);
        copy.appendChild(document.createTextNode(copyText.slice(1)));
      } else {
        copy.textContent = copyText;
      }
    }
    renderFooterDepts(map);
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
    var has = function (k) { return Object.prototype.hasOwnProperty.call(map, k); };
    var titleEl = document.getElementById("solutionTitle");
    if (titleEl && has("solution_title")) {
      var titleText = String(map.solution_title == null ? "" : map.solution_title).trim();
      if (!titleText) {
        titleEl.hidden = true;
      } else {
        titleEl.hidden = false;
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
      var tk = "sol_" + i + "_title";
      var dk = "sol_" + i + "_desc";
      var t = map[tk];
      var d = map[dk];
      var tags = map["sol_" + i + "_tags"];
      if (has(tk)) {
        var h3 = slide.querySelector("[data-sol-title]");
        if (h3) {
          var tv = String(t == null ? "" : t).trim();
          h3.hidden = !tv;
          if (tv) h3.textContent = tv;
        }
      }
      if (has(dk)) {
        var p = slide.querySelector("[data-sol-desc]");
        if (p) {
          var dv = String(d == null ? "" : d).trim();
          p.hidden = !dv;
          if (dv) p.textContent = dv;
        }
      }
      var tagsKey = "sol_" + i + "_tags";
      if (has(tagsKey)) {
        var list = String(tags == null ? "" : tags).split(/[,\uff0c]/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 3);
        var ul = slide.querySelector("[data-sol-tags]");
        if (ul) {
          while (ul.firstChild) ul.removeChild(ul.firstChild);
          ul.hidden = !list.length;
          list.forEach(function (tag) {
            var li = document.createElement("li");
            li.textContent = tag;
            ul.appendChild(li);
          });
        }
      }
    }
  }

  /* ---------- 어드민 설정 반영: 파트너·고객사 띠(마퀴) ---------- */
  function parseJsonList(raw) {
    if (raw == null) return [];
    if (Array.isArray(raw)) return raw;
    var s = String(raw).trim();
    if (!s) return [];
    try {
      var parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) { return []; }
  }

  var partnerNames = [];
  var partnersKey = "";
  var partnersLastVpWidth = 0;
  var partnersResizeTimer = null;

  function buildPartnerList(names, dup) {
    var ul = document.createElement("ul");
    ul.className = "partners-list";
    if (dup) ul.setAttribute("aria-hidden", "true");
    names.forEach(function (name) {
      var li = document.createElement("li");
      li.className = "partner-name";
      li.textContent = name;
      ul.appendChild(li);
    });
    return ul;
  }

  /* 항목 수와 무관하게 끊김 없는 무한 마퀴
     · set1: 화면 폭의 1.5배 이상이 될 때까지 같은 목록을 반복 채움
     · set2: set1과 동일한 세트를 1벌 더 복제 → translateX(-50%)가 정확히 한 세트 폭이 되어 끊김 없이 반복 */
  function renderPartnersMarquee() {
    var section = document.getElementById("partners");
    var track = document.getElementById("partnersTrack");
    if (!section || !track || !partnerNames.length) return;
    var viewport = section.querySelector(".partners-viewport");
    if (!viewport) return;

    while (track.firstChild) track.removeChild(track.firstChild);
    track.classList.remove("is-running");
    track.style.removeProperty("--partners-duration");

    /* 움직임 줄이기(prefers-reduced-motion: reduce) 설정에서도 파트너 마퀴는 항상 복제·실행한다 */
    var vpWidth = viewport.clientWidth;
    if (!vpWidth) return;
    partnersLastVpWidth = vpWidth;
    var target = Math.max(vpWidth * 1.5, vpWidth + 240);

    /* 한 벌 폭을 재서 화면 폭보다 충분히 넓어질 때까지 반복 횟수를 정한다 */
    var probe = buildPartnerList(partnerNames, false);
    track.appendChild(probe);
    var oneWidth = probe.getBoundingClientRect().width;
    if (!oneWidth) { track.removeChild(probe); return; }
    var reps = Math.max(1, Math.ceil(target / oneWidth));
    var repeated = [];
    for (var i = 0; i < reps; i++) repeated = repeated.concat(partnerNames);

    var set1 = buildPartnerList(repeated, false);
    track.replaceChild(set1, probe);
    var setWidth = set1.getBoundingClientRect().width;
    var set2 = buildPartnerList(repeated, true);
    track.appendChild(set2);

    /* 너비 비례 일정 속도(약 68px/s) — 항목이 적어도 같은 속도로 자연스럽게 흐른다 */
    var duration = Math.min(60, Math.max(14, setWidth / 68));
    track.style.setProperty("--partners-duration", duration.toFixed(1) + "s");
    void track.offsetWidth; /* 애니메이션을 처음부터 다시 시작 */
    track.classList.add("is-running");
  }

  function applyPartners(map) {
    var section = document.getElementById("partners");
    var track = document.getElementById("partnersTrack");
    if (!section || !track) return;
    var names = parseJsonList(map && map.partners_json).map(function (n) {
      if (n && typeof n === "object") n = n.name;
      return String(n == null ? "" : n).trim();
    }).filter(Boolean);
    var hero = document.getElementById("hero");
    var key = names.join("|");
    /* 캐시 반영 뒤 같은 목록이 다시 들어오면 애니메이션을 불필요하게 재시작하지 않는다 */
    if (key === partnersKey && !section.hidden && track.firstChild) return;
    partnersKey = key;
    partnerNames = names;
    if (!names.length) {
      while (track.firstChild) track.removeChild(track.firstChild);
      track.classList.remove("is-running");
      track.style.removeProperty("--partners-duration");
      section.hidden = true;
      if (hero) hero.classList.remove("has-partners");
      partnersLastVpWidth = 0;
      return;
    }
    section.hidden = false;
    if (hero) hero.classList.add("has-partners");
    renderPartnersMarquee();
  }

  window.addEventListener("resize", function () {
    if (!partnerNames.length) return;
    clearTimeout(partnersResizeTimer);
    partnersResizeTimer = setTimeout(function () {
      var section = document.getElementById("partners");
      var viewport = section && section.querySelector(".partners-viewport");
      if (!viewport) return;
      if (viewport.clientWidth === partnersLastVpWidth) return;
      renderPartnersMarquee();
    }, 180);
  });

  /* ---------- 어드민 설정 반영: 전국 네트워크 ---------- */
  function networkCountNumber(count) {
    var s = String(count == null ? "" : count).replace(/,/g, "");
    var m = s.match(/\d+(?:\.\d+)?/);
    if (!m) return 0;
    var n = parseFloat(m[0]);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function applyNetwork(map) {
    var body = document.getElementById("networkBody");
    if (!body) return;
    var statsEl = document.getElementById("networkStats");
    var regionsCard = document.getElementById("networkRegionsCard");
    var regionsEl = document.getElementById("networkRegions");
    var citiesCard = document.getElementById("networkCitiesCard");
    var citiesEl = document.getElementById("networkCities");
    var panels = document.getElementById("networkPanels");

    function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }

    var stats = parseJsonList(map && map.network_stats_json).map(function (it) {
      if (!it || typeof it !== "object") return null;
      var value = String(it.value == null ? "" : it.value).trim();
      var label = String(it.label == null ? "" : it.label).trim();
      if (!value && !label) return null;
      return { value: value, label: label };
    }).filter(Boolean);

    var regions = parseJsonList(map && map.network_regions_json).map(function (it) {
      if (!it || typeof it !== "object") return null;
      var name = String(it.name == null ? "" : it.name).trim();
      var count = String(it.count == null ? "" : it.count).trim();
      if (!name && !count) return null;
      return { name: name, count: count };
    }).filter(Boolean);

    var cities = parseJsonList(map && map.network_cities_json).map(function (c) {
      if (c && typeof c === "object") c = c.name;
      return String(c == null ? "" : c).trim();
    }).filter(Boolean);

    /* 숫자 배지 */
    if (statsEl) {
      clear(statsEl);
      statsEl.hidden = !stats.length;
      stats.forEach(function (s) {
        var li = document.createElement("li");
        li.className = "network-stat";
        if (s.value) {
          var v = document.createElement("strong");
          v.className = "network-stat-value";
          v.textContent = s.value;
          li.appendChild(v);
        }
        if (s.label) {
          var l = document.createElement("span");
          l.className = "network-stat-label";
          l.textContent = s.label;
          li.appendChild(l);
        }
        statsEl.appendChild(li);
      });
    }

    /* 지역별 분포 가로 바: 숫자 부분을 읽어 최대값 대비 비율로 길이 계산 */
    var maxNum = 0;
    regions.forEach(function (r) { var n = networkCountNumber(r.count); if (n > maxNum) maxNum = n; });
    if (regionsCard && regionsEl) {
      clear(regionsEl);
      regionsCard.hidden = !regions.length;
      regions.forEach(function (r) {
        var li = document.createElement("li");
        li.className = "network-bar-row";
        var nm = document.createElement("span");
        nm.className = "network-bar-name";
        nm.textContent = r.name || "-";
        var track = document.createElement("span");
        track.className = "network-bar-track";
        var fill = document.createElement("span");
        fill.className = "network-bar-fill";
        var n = networkCountNumber(r.count);
        var pct = (n > 0 && maxNum > 0) ? Math.max(6, Math.round((n / maxNum) * 1000) / 10) : 6;
        if (pct > 100) pct = 100;
        fill.style.width = pct + "%";
        track.appendChild(fill);
        var val = document.createElement("span");
        val.className = "network-bar-count";
        val.textContent = r.count;
        li.appendChild(nm);
        li.appendChild(track);
        li.appendChild(val);
        regionsEl.appendChild(li);
      });
    }

    /* 운영 거점 도시 칩 */
    if (citiesCard && citiesEl) {
      clear(citiesEl);
      citiesCard.hidden = !cities.length;
      cities.forEach(function (c) {
        var li = document.createElement("li");
        li.className = "network-chip";
        li.textContent = c;
        citiesEl.appendChild(li);
      });
    }

    var visibleCards = (regions.length ? 1 : 0) + (cities.length ? 1 : 0);
    if (panels) panels.classList.toggle("is-single", visibleCards === 1);

    /* 목록이 전부 비어 있으면 본문 전체를 숨겨 빈 박스가 남지 않게 한다 */
    var any = stats.length > 0 || regions.length > 0 || cities.length > 0;
    body.hidden = !any;
    if (any) body.classList.add("in");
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

  function normalizeNoticeDate(v) {
    var s = String(v == null ? "" : v).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
  }

  function applyNotice(map) {
    var enabled = String((map && map.notice_enabled) || "").trim().toLowerCase() === "true";
    var title = String((map && map.notice_title) || "").trim();
    var body = String((map && map.notice_body) || "").trim();
    var image = String((map && map.notice_image_url) || "").trim();
    if (!enabled || (!title && !body && !image)) return;
    var startDate = normalizeNoticeDate(map && map.notice_start_date);
    var endDate = normalizeNoticeDate(map && map.notice_end_date);
    var today = seoulDateKey();
    if (startDate && today < startDate) return;
    if (endDate && today > endDate) return;
    if (noticeHiddenToday()) return;
    var modal = document.getElementById("modalNotice");
    if (!modal) return;
    var titleEl = document.getElementById("modalNoticeTitle");
    var bodyEl = document.getElementById("modalNoticeBody");
    if (titleEl) { titleEl.textContent = title || "공지사항"; titleEl.hidden = false; }
    if (bodyEl) { bodyEl.textContent = body; bodyEl.hidden = !body; }
    var imgWrap = document.getElementById("modalNoticeImageWrap");
    var imgEl = document.getElementById("modalNoticeImage");
    if (imgWrap && imgEl) {
      if (image) {
        imgEl.onerror = function () {
          imgWrap.hidden = true;
          if (!title && !body && !modal.hidden) closeModal(modal);
        };
        imgEl.alt = title || "공지 이미지";
        imgEl.src = image;
        imgWrap.hidden = false;
      } else {
        imgEl.onerror = null;
        imgEl.removeAttribute("src");
        imgWrap.hidden = true;
      }
    }
    if (modal.hidden) openModal("modalNotice");
  }

  /* 어드민 설정 문구 반영(줄바꿈은 <br>로 유지 · 빈 문자열은 숨김) */
  function setSettingMultiline(key, value) {
    var el = document.querySelector('[data-setting="' + key + '"]');
    if (!el) return;
    var text = String(value == null ? "" : value).replace(/\r\n?/g, "\n").trim();
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    while (el.firstChild) el.removeChild(el.firstChild);
    text.split("\n").forEach(function (line, i) {
      if (i > 0) el.appendChild(document.createElement("br"));
      el.appendChild(document.createTextNode(line));
    });
  }

  function applySettingsMap(map, opts) {
    var has = function (k) { return Object.prototype.hasOwnProperty.call(map, k); };
    if (has("hero_title")) {
      var heroTitleEl = $("#hero-title");
      if (heroTitleEl) {
        var heroTitleText = String(map.hero_title == null ? "" : map.hero_title).trim();
        if (!heroTitleText) heroTitleEl.hidden = true;
        else { heroTitleEl.hidden = false; setHeroTitle(map.hero_title); }
      }
    }
    if (has("hero_sub")) {
      var heroSub = $("#hero-sub");
      if (heroSub) {
        var heroSubText = String(map.hero_sub == null ? "" : map.hero_sub).trim();
        if (!heroSubText) heroSub.hidden = true;
        else { heroSub.hidden = false; heroSub.textContent = map.hero_sub; }
      }
    }
    if (has("hero_badge")) setBadgeText("heroBadgeText", map.hero_badge, document.getElementById("heroBadge"));
    if (has("solution_badge")) setBadgeText("solutionBadge", map.solution_badge);
    if (has("news_badge")) setBadgeText("newsBadge", map.news_badge);
    if (has("download_badge")) setBadgeText("downloadBadge", map.download_badge);
    if (has("download_title")) setSettingMultiline("download_title", map.download_title);
    if (has("contact_badge")) setBadgeText("contactBadge", map.contact_badge);
    if (has("contact_title")) setSettingMultiline("contact_title", map.contact_title);
    if (has("contact_sub")) setSettingMultiline("contact_sub", map.contact_sub);
    if (has("contact_card_sub")) setSettingMultiline("contact_card_sub", map.contact_card_sub);
    if (has("news_title")) {
      var newsTitle = $("#news-title");
      if (newsTitle) {
        var newsTitleText = String(map.news_title == null ? "" : map.news_title).trim();
        if (!newsTitleText) newsTitle.hidden = true;
        else { newsTitle.hidden = false; newsTitle.textContent = map.news_title; }
      }
    }
    if (has("news_sub")) {
      var newsSub = $("#news-sub");
      if (newsSub) {
        var newsSubText = String(map.news_sub == null ? "" : map.news_sub).trim();
        if (!newsSubText) newsSub.hidden = true;
        else { newsSub.hidden = false; newsSub.textContent = map.news_sub; }
      }
    }
    if (map.contact_tel) applyTel(map.contact_tel);
    if (has("kakao_url")) applyKakao(map.kakao_url);
    applyDownloadLinks(map);
    if (has("order_enabled")) applyOrderEnabled(map.order_enabled);
    applyHeroPos(map.hero_pos);
    applyAlignments(map.news_align, map.cards_align);
    if (has("network_badge")) setBadgeText("networkBadge", map.network_badge);
    if (has("network_title")) setSettingMultiline("network_title", map.network_title);
    if (has("network_sub")) setSettingMultiline("network_sub", map.network_sub);
    if (has("partners_title")) setSettingMultiline("partners_title", map.partners_title);
    applySolution(map);
    applyNetwork(map);
    applyPartners(map);
    renderFooterBiz(map);
    if (!(opts && opts.skipNotice)) applyNotice(map);
    applyOrderItems(map);
  }

  var SETTINGS_CACHE_KEY = "raetive_settings_cache";
  function finishHydration() {
    document.documentElement.classList.remove("is-hydrating");
  }
  function readSettingsCache() {
    try {
      var raw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      return parsed;
    } catch (err) { return null; }
  }
  function saveSettingsCache(map) {
    try { window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(map)); } catch (err) {}
  }

  function loadContent() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey || typeof fetch !== "function") {
      finishHydration();
      return;
    }
    var base = String(CFG.supabaseUrl).replace(/\/$/, "") + "/rest/v1/";

    /* 카드와 발행일자(card_dates_json)를 함께 받아 한 번에 그린다 — 각각 실패해도 나머지는 반영 */
    var cardsReq = fetchJson(base + "trust_cards?select=*&is_visible=eq.true&order=sort_order.asc")
      .catch(function () { return null; });
    var settingsReq = fetchJson(base + "site_settings?select=*")
      .then(function (rows) {
        if (!Array.isArray(rows)) return null;
        var map = {};
        rows.forEach(function (r) { if (r && r.key) map[r.key] = r.value; });
        applySettingsMap(map);
        saveSettingsCache(map);
        return map;
      })
      .catch(function () { return null; })
      .then(function (map) { finishHydration(); return map; });

    Promise.all([cardsReq, settingsReq]).then(function (res) {
      var cards = res[0];
      var map = res[1];
      var dates = map ? parseCardDates(map.card_dates_json) : null;
      /* 통신 실패(cards === null)는 기존 기본 HTML 유지, 성공 응답이 빈 배열이면 섹션 숨김 */
      if (Array.isArray(cards)) {
        if (cards.length) renderCards(cards, dates);
        else hideNewsSection();
      }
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

  /* ---------- PC 프로그램 설치 안내 모달 (큰 글씨 · .msi 3단계) ----------
     버튼 href가 .msi로 끝날 때만 클릭을 가로채 안내 모달을 연다.
     나중에 어드민에서 다른 주소로 바꾸면 모달 없이 원래 링크로 바로 이동한다. */
  var APP_GUIDE_MAP = {
    dlAdminPc: { kind: "pc", title: "💻 래티브 관리자 PC 설치 안내", button: "PC 설치 파일 다운로드" },
    dlStorePc: { kind: "pc", title: "💻 래티브 가맹점 PC 설치 안내", button: "PC 설치 파일 다운로드" }
  };
  var APP_GUIDE_DONE_TEXT = "받기 시작했습니다. 화면 위 알림을 확인해 주세요.";

  function linkPathLower(a) {
    var href = a && a.getAttribute("href");
    if (!href) return "";
    try {
      return String(new URL(href, window.location.href).pathname || "").toLowerCase();
    } catch (err) {
      return String(href).split(/[?#]/)[0].toLowerCase();
    }
  }

  function appGuideInfoFor(a) {
    if (!a || !a.id || !Object.prototype.hasOwnProperty.call(APP_GUIDE_MAP, a.id)) return null;
    var info = APP_GUIDE_MAP[a.id];
    var path = linkPathLower(a);
    if (info.kind === "pc" && !/\.msi$/.test(path)) return null;
    return info;
  }

  function openAppGuide(a) {
    var info = appGuideInfoFor(a);
    var modal = document.getElementById("modalAppGuide");
    if (!info || !modal) return false;
    var href = a.getAttribute("href") || "";
    var titleEl = document.getElementById("appGuideTitle");
    var pcEl = document.getElementById("appGuideStepsPc");
    var dotnetEl = document.getElementById("appGuidePcDotnet");
    var dlEl = document.getElementById("appGuideDownload");
    var statusEl = document.getElementById("appGuideStatus");
    if (titleEl) titleEl.textContent = info.title;
    if (pcEl) pcEl.hidden = false;
    if (dotnetEl) dotnetEl.hidden = false;
    if (dlEl) {
      dlEl.setAttribute("href", href);
      dlEl.setAttribute("download", "");
      dlEl.textContent = info.button;
    }
    if (statusEl) { statusEl.hidden = true; statusEl.textContent = ""; }
    openModal("modalAppGuide");
    return true;
  }

  document.addEventListener("click", function (e) {
    var link = e.target && e.target.closest ? e.target.closest("#dlAdminPc, #dlStorePc") : null;
    if (!link) return;
    /* .msi가 아니면(플레이스토어 등) 가로채지 않고 원래 링크대로 이동 */
    if (openAppGuide(link)) e.preventDefault();
  });

  var appGuideDownload = document.getElementById("appGuideDownload");
  if (appGuideDownload) {
    appGuideDownload.addEventListener("click", function () {
      /* 실제 다운로드는 그대로 진행하고, 창은 닫지 않은 채 안내 문구만 보여 준다 */
      var statusEl = document.getElementById("appGuideStatus");
      if (statusEl) {
        statusEl.textContent = APP_GUIDE_DONE_TEXT;
        statusEl.hidden = false;
      }
    });
  }

  /* ---------- 문의 폼 (제출 즉시 접수 → Supabase 저장) ---------- */
  var form = $("#contactForm");
  if (form) {
    var errorBox = $("#formError");
    var doneBox = $("#contactDone");
    var againBtn = $("#contactAgain");
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.textContent : "문의 접수하기";
    var honeypot = $("#cf-hp");
    var sending = false;

    var fieldName = $("#cf-name");
    var fieldPhone = $("#cf-phone");
    var fieldRegion = $("#cf-region");
    var fieldType = $("#cf-type");
    var fieldMessage = $("#cf-message");
    var fieldConsent = $("#cf-consent");

    function showError(msg, field) {
      errorBox.textContent = msg;
      errorBox.hidden = false;
      if (field) field.focus({ preventScroll: false });
    }
    function clearError() {
      errorBox.hidden = true;
      errorBox.textContent = "";
    }
    function showFailError() {
      errorBox.textContent = "접수에 실패했습니다. 잠시 후 다시 시도하시거나 ";
      var tel = document.createElement("a");
      tel.href = CFG.telLink || "tel:16881825";
      tel.textContent = CFG.tel || "1688-1825";
      tel.setAttribute("data-tel-link", "");
      errorBox.appendChild(tel);
      errorBox.appendChild(document.createTextNode("로 전화해 주세요."));
      errorBox.hidden = false;
    }
    function setSending(on) {
      sending = !!on;
      if (submitBtn) {
        submitBtn.disabled = !!on;
        submitBtn.textContent = on ? "접수 중..." : submitLabel;
      }
      form.setAttribute("aria-busy", on ? "true" : "false");
    }
    function showDone() {
      clearError();
      form.hidden = true;
      if (doneBox) {
        doneBox.hidden = false;
        if (doneBox.scrollIntoView) doneBox.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    function resetContactForm() {
      form.reset();
      $all("input, select, textarea", form).forEach(function (el) { el.classList.remove("invalid"); });
      clearError();
      if (doneBox) doneBox.hidden = true;
      form.hidden = false;
      setSending(false);
      if (fieldName) fieldName.focus({ preventScroll: true });
    }

    function sendMailNotice(data) {
      /* 메일 알림은 참고용(best effort) — 실패해도 접수 결과에 영향 없음 */
      try {
        fetch("https://formsubmit.co/ajax/" + (CFG.adminEmail || "platform2416@gmail.com"), {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: "[래티브플랫폼] 새 문의 — " + data.name,
            이름: data.name,
            연락처: data.phone,
            지역: data.region,
            "문의 유형": data.inquiry_type,
            "문의 내용": data.message || "(없음)",
            _template: "table",
            _captcha: "false"
          })
        }).catch(function () {});
      } catch (err) {}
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

    if (againBtn) againBtn.addEventListener("click", resetContactForm);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      clearError();

      [fieldName, fieldPhone, fieldRegion, fieldType].forEach(function (el) { el.classList.remove("invalid"); });

      if (!fieldName.value.trim()) { fieldName.classList.add("invalid"); showError("이름 또는 상호를 입력해 주세요.", fieldName); return; }
      if (!fieldPhone.value.trim()) { fieldPhone.classList.add("invalid"); showError("연락처를 입력해 주세요.", fieldPhone); return; }
      if (!/^[0-9+\-\s()]{8,20}$/.test(fieldPhone.value.trim())) { fieldPhone.classList.add("invalid"); showError("연락처를 숫자로 정확히 입력해 주세요.", fieldPhone); return; }
      if (!fieldRegion.value.trim()) { fieldRegion.classList.add("invalid"); showError("지역을 입력해 주세요. (예: 서울 강남구)", fieldRegion); return; }
      if (!fieldType.value) { fieldType.classList.add("invalid"); showError("문의 유형을 선택해 주세요.", fieldType); return; }
      if (!fieldConsent.checked) { showError("개인정보 수집·이용에 동의해 주세요.", fieldConsent); return; }

      /* 허니팟(사람에게는 안 보이는 칸)이 채워져 있으면 조용히 완료 화면 */
      if (honeypot && honeypot.value.trim()) { showDone(); return; }

      var payload = {
        name: fieldName.value.trim().slice(0, 120),
        phone: fieldPhone.value.trim().slice(0, 30),
        region: fieldRegion.value.trim().slice(0, 120),
        inquiry_type: fieldType.value.slice(0, 80),
        message: fieldMessage.value.trim() ? fieldMessage.value.trim().slice(0, 2000) : null,
        source: "homepage"
      };

      if (!CFG.supabaseUrl || !CFG.supabaseKey || typeof fetch !== "function") {
        showFailError();
        return;
      }

      setSending(true);
      fetch(String(CFG.supabaseUrl).replace(/\/$/, "") + "/rest/v1/inquiries", {
        method: "POST",
        headers: {
          apikey: CFG.supabaseKey,
          Authorization: "Bearer " + CFG.supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify(payload)
      }).then(function (res) {
        setSending(false);
        if (res.ok) {
          showDone();
          sendMailNotice(payload);
          return;
        }
        showFailError();
      }, function () {
        setSending(false);
        showFailError();
      });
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
    var orderEmptyMsg = $("#orderEmptyMsg");
    var orderSubmitBtn = orderForm.querySelector('button[type="submit"]');
    var orderTotalLines = $("#orderTotalLines");
    var orderTotalAmount = $("#orderTotalAmount");
    var orderName = $("#orderName");
    var orderPhone = $("#orderPhone");
    var orderConsent = $("#orderConsent");
    var orderError = $("#orderError");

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
      /* 노출 품목이 하나도 없으면 기본 물품을 되살리지 않고 안내문만 표시·주문하기 비활성 */
      var hasItems = combined.length > 0;
      if (orderEmptyMsg) orderEmptyMsg.hidden = hasItems;
      orderForm.classList.toggle("is-empty", !hasItems);
      if (orderSubmitBtn) orderSubmitBtn.disabled = !hasItems;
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
          /* 저장된 배열은 빈 배열·전부 노출 OFF도 그대로 반영한다(키 자체가 없을 때만 기본 2종 유지) */
          orderItems = parsed.map(normalizeOrderItem).filter(function (x) { return !!x; });
          orderCart = [];
          changed = true;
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

  /* 기준 카드 버튼(동적 생성) — 클릭 시 문의 섹션으로 부드럽게 이동 */
  document.addEventListener("click", function (e) {
    var cta = e.target && e.target.closest ? e.target.closest(".news-cta") : null;
    if (!cta) return;
    var target = document.getElementById("contact");
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    try { history.replaceState(null, "", "#contact"); } catch (err) {}
  });

  /* ---------- 초기화 ---------- */
  initReveal();
  initHeroVideo();
  initSolutionSlider();
  newsSlider = createNewsSlider();

  /* ---------- Supabase 콘텐츠 반영(실패 시 기본 HTML 유지) ---------- */
  var cachedSettings = readSettingsCache();
  if (cachedSettings) {
    try { applySettingsMap(cachedSettings, { skipNotice: true }); } catch (err) {}
  }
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

/* ---------- 홈페이지 바로가기 설치(PWA) ---------- */
(function () {
  var installBtn = document.getElementById("installAppBtn");
  var standaloneNote = document.getElementById("installGuideStandalone");
  var deferredPrompt = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }

  function syncStandaloneNote() {
    if (standaloneNote) standaloneNote.hidden = !isStandalone();
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    if (installBtn) {
      installBtn.innerHTML = '<span class="install-emoji" aria-hidden="true">✅</span> 홈페이지 바로가기 설치됨';
    }
  });

  if (installBtn) {
    installBtn.addEventListener("click", function (e) {
      if (deferredPrompt) {
        // 크롬 계열: 브라우저 설치 팝업을 바로 띄운다 (안내 모달은 열지 않음)
        e.preventDefault();
        e.stopPropagation();
        var promptEvent = deferredPrompt;
        deferredPrompt = null;
        try { promptEvent.prompt(); } catch (err) {}
        if (promptEvent.userChoice && promptEvent.userChoice.then) {
          promptEvent.userChoice.then(function () {}, function () {});
        }
        return;
      }
      // beforeinstallprompt가 없는 경우(iOS Safari 등)·이미 설치된 경우: 안내 모달이 열린다
      syncStandaloneNote();
    });
  }

  // 서비스워커 등록 (network-first 패스스루)
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();

/* ---------- 결제 안내 (테스트) · 포트원 V2 KG이니시스 테스트 결제창 ---------- */
(function () {
  "use strict";

  var form = document.getElementById("payForm");
  if (!form) return;

  var CFG = window.RAETIVE_CONFIG || {};
  var PORTONE_CFG = CFG.portone || {};
  var STORE_ID = PORTONE_CFG.storeId || "";
  var CHANNEL_KEY = PORTONE_CFG.channelKey || "";
  var ORDER_NAME = PORTONE_CFG.orderName || "래티브플랫폼 기본형(테스트)";
  var TOTAL_AMOUNT = 1000;
  var PAYMENT_ID_PREFIX = "raetive-test-";

  var nameEl = document.getElementById("payName");
  var phoneEl = document.getElementById("payPhone");
  var emailEl = document.getElementById("payEmail");
  var errorEl = document.getElementById("payError");
  var statusEl = document.getElementById("payStatus");
  var submitBtn = document.getElementById("paySubmitBtn");
  var btnDefaultHtml = submitBtn ? submitBtn.innerHTML : "테스트 결제하기";
  var sending = false;

  function clearError() {
    if (errorEl) { errorEl.hidden = true; errorEl.textContent = ""; }
    [nameEl, phoneEl, emailEl].forEach(function (el) { if (el) el.classList.remove("invalid"); });
  }

  function showError(msg, field) {
    if (statusEl) statusEl.hidden = true;
    if (errorEl) { errorEl.textContent = msg; errorEl.hidden = false; }
    if (field && typeof field.focus === "function") field.focus();
  }

  function showStatus(type, title, lines) {
    if (!statusEl) return;
    clearError();
    statusEl.className = "pay-status is-" + type;
    while (statusEl.firstChild) statusEl.removeChild(statusEl.firstChild);
    var strong = document.createElement("strong");
    strong.className = "pay-status-title";
    strong.textContent = title;
    statusEl.appendChild(strong);
    (lines || []).forEach(function (line) {
      var span = document.createElement("span");
      span.className = "pay-status-line";
      span.textContent = line;
      statusEl.appendChild(span);
    });
    statusEl.hidden = false;
  }

  function utf8Bytes(str) {
    try {
      if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str).length;
    } catch (err) {}
    var s = encodeURIComponent(str);
    var m = s.match(/%[0-9A-F]{2}/g);
    return m ? s.length - 2 * m.length : s.length;
  }

  function isCancel(code, message) {
    return /CANCEL|CANCELED|CANCELLED|취소/i.test(String(code || "") + " " + String(message || ""));
  }

  function newPaymentId() {
    var rnd = Math.random().toString(36).slice(2, 8);
    /* KG이니시스 paymentId 40자 이하 ASCII — 33자 */
    return PAYMENT_ID_PREFIX + Date.now() + "-" + rnd;
  }

  function showResult(res) {
    if (!res) {
      showStatus("error", "결제 결과를 받지 못했습니다.", ["잠시 후 다시 시도해 주세요."]);
      return;
    }
    if (res.code !== undefined && res.code !== null && res.code !== "") {
      var msg = res.pgMessage || res.message || "결제가 완료되지 않았습니다.";
      if (isCancel(res.code, msg)) {
        showStatus("cancel", "테스트 결제를 취소했습니다.", ["결제창을 닫아 결제가 진행되지 않았습니다. 다시 시도해 주세요."]);
      } else {
        var errLines = [msg];
        if (res.code) errLines.push("오류 코드: " + res.code);
        showStatus("error", "결제창을 열지 못했습니다.", errLines);
      }
      return;
    }
    var lines = [];
    if (res.paymentId) lines.push("결제 아이디: " + res.paymentId);
    if (res.txId) lines.push("거래 아이디: " + res.txId);
    lines.push("테스트 결제이므로 실제 금액은 청구·출금되지 않았습니다.");
    showStatus("success", "테스트 결제가 완료되었습니다.", lines);
  }

  function setSending(on) {
    sending = on;
    if (!submitBtn) return;
    submitBtn.disabled = on;
    submitBtn.innerHTML = on ? "결제창 여는 중..." : btnDefaultHtml;
  }

  function validateCustomer() {
    var fullName = nameEl ? nameEl.value.trim() : "";
    var phoneNumber = phoneEl ? phoneEl.value.trim() : "";
    var email = emailEl ? emailEl.value.trim() : "";
    clearError();
    if (!fullName) { if (nameEl) nameEl.classList.add("invalid"); showError("이름을 입력해 주세요.", nameEl); return null; }
    if (utf8Bytes(fullName) > 30) { if (nameEl) nameEl.classList.add("invalid"); showError("이름은 한글 기준 10자 이내로 입력해 주세요.", nameEl); return null; }
    if (!phoneNumber) { if (phoneEl) phoneEl.classList.add("invalid"); showError("휴대폰 번호를 입력해 주세요.", phoneEl); return null; }
    if (!/^[0-9+\-\s()]{8,20}$/.test(phoneNumber)) { if (phoneEl) phoneEl.classList.add("invalid"); showError("휴대폰 번호를 숫자로 정확히 입력해 주세요.", phoneEl); return null; }
    if (!email) { if (emailEl) emailEl.classList.add("invalid"); showError("이메일을 입력해 주세요.", emailEl); return null; }
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) { if (emailEl) emailEl.classList.add("invalid"); showError("이메일 형식을 확인해 주세요.", emailEl); return null; }
    return { fullName: fullName, phoneNumber: phoneNumber, email: email };
  }

  [nameEl, phoneEl, emailEl].forEach(function (el) {
    if (!el) return;
    el.addEventListener("input", function () { clearError(); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var customer = validateCustomer();
    if (!customer) return;

    if (!window.PortOne || typeof window.PortOne.requestPayment !== "function") {
      showError("결제 모듈을 불러오지 못했습니다. 잠시 후 새로고침하여 다시 시도해 주세요.");
      return;
    }
    if (!STORE_ID || !CHANNEL_KEY) {
      showError("결제 설정을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
      return;
    }

    var request = {
      storeId: STORE_ID,
      channelKey: CHANNEL_KEY,
      paymentId: newPaymentId(),
      orderName: ORDER_NAME,
      totalAmount: TOTAL_AMOUNT,
      currency: "CURRENCY_KRW",
      payMethod: "CARD",
      customer: customer,
      /* PC는 반환값, 모바일은 이 주소로 리다이렉트되어 결과를 받는다 */
      redirectUrl: window.location.origin + window.location.pathname
    };

    if (statusEl) statusEl.hidden = true;
    setSending(true);
    Promise.resolve()
      .then(function () { return window.PortOne.requestPayment(request); })
      .then(function (res) {
        setSending(false);
        showResult(res);
      }, function (err) {
        setSending(false);
        var code = (err && (err.code || err.name)) || "";
        var msg = (err && (err.pgMessage || err.message)) || "결제 처리 중 오류가 발생했습니다.";
        if (isCancel(code, msg)) {
          showStatus("cancel", "테스트 결제를 취소했습니다.", ["결제창을 닫아 결제가 진행되지 않았습니다. 다시 시도해 주세요."]);
        } else {
          var lines = [msg];
          if (code) lines.push("오류 코드: " + code);
          showStatus("error", "결제창을 열지 못했습니다.", lines);
        }
      });
  });

  /* 모바일 리다이렉트 결제 후 돌아왔을 때 결과 표시 (?paymentId=raetive-test-… 또는 code·message) */
  (function handleRedirectReturn() {
    var q;
    try { q = new URLSearchParams(window.location.search); } catch (err) { return; }
    var pid = q.get("paymentId") || "";
    if (pid.indexOf(PAYMENT_ID_PREFIX) !== 0) return;
    var code = q.get("code");
    var res = {
      paymentId: pid,
      txId: q.get("txId") || "",
      code: code === null ? undefined : code,
      message: q.get("message") || "",
      pgMessage: q.get("pgMessage") || ""
    };
    showResult(res);
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    } catch (err2) {}
    var sec = document.getElementById("payment");
    if (sec && typeof sec.scrollIntoView === "function") {
      window.setTimeout(function () {
        try { sec.scrollIntoView({ behavior: "auto", block: "start" }); } catch (err3) {}
      }, 80);
    }
  })();
})();
