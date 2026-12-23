/* =========================================================
   래티브플랫폼 홈페이지 서비스워커
   · 네트워크 우선(pass-through) — 항상 네트워크를 먼저 요청하므로
     ?v= 버전 갱신을 캐시가 막지 않습니다.
   · 네트워크가 끊겼을 때만 저장해 둔 사본(오프라인 폴백)을 보여줍니다.
   ========================================================= */
var CACHE_NAME = "raetive-home-sw-v3";

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) { return key.indexOf("raetive-home-") === 0 && key !== CACHE_NAME; })
          .map(function (key) { return caches.delete(key); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                 // 외부(CDN·Supabase 등)는 그대로 통과
  if (url.pathname.indexOf("/admin/") === 0 || url.pathname.indexOf("/raetive-platform/admin/") === 0) return; // 어드민은 어드민 서비스워커가 담당

  event.respondWith(
    fetch(req).then(function (res) {
      // 정상 응답만 오프라인 폴백용으로 저장
      if (res && res.ok && res.status === 200 && res.type === "basic" && !req.headers.has("range")) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        return new Response("오프라인 상태입니다.", {
          status: 503,
          statusText: "Offline",
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      });
    })
  );
});
