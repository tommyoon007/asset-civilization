/* 자산 문명 — 서비스 워커 (오프라인 실행 + PWA 설치 지원) */
const VERSION = "assetciv-1798294522";
// 단계 그림(assets/stages/*.webp)과 영상(assets/videos/*.mp4)은 용량이 커서 여기서 미리 받지 않는다.
// 화면에 필요할 때 그 한 장·그 한 편만 받아 캐시하고, 한 번 받은 것은 다시 네트워크로 요청하지 않는다.
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./manifest-v2.json",
  "./js/diorama.js",
  "./js/app.js",
  "./data/market_history.json",
  "./data/account_history.json",
  "./icon-castle-192.png",
  "./icon-castle-512.png",
  "./icon-castle-maskable-512.png",
  "./icon-castle-favicon-32.png",
  "./icon-castle-apple-touch-180.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.all(SHELL.map((u) => cache.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 용량 큰 불변 미디어(단계 그림·영상)인지
function isMedia(pathname) {
  return /\/assets\/stages\/.+\.webp$/i.test(pathname) || /\/assets\/videos\/.+\.mp4$/i.test(pathname);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 페이지 이동: 네트워크 우선, 실패 시 캐시된 index
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }

  // 단계 그림·영상: 캐시 우선 — 있으면 곧바로 돌려주고 네트워크는 건드리지 않는다.
  // 없을 때만 한 번 받아서 캐시한다(영상은 Range 요청이라 통째로 받아 캐시).
  if (isMedia(url.pathname)) {
    event.respondWith(
      caches.match(req).then((hit) => {
        if (hit) return hit;
        const netReq = req.headers.has("range")
          ? new Request(req.url, { credentials: "same-origin" })
          : req;
        return fetch(netReq).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req.url, copy)).catch(() => null);
          }
          return res;
        });
      }).catch(() => Response.error())
    );
    return;
  }

  // 그 밖의 셸 자원(JS/CSS/JSON/아이콘): 캐시 우선 + 백그라운드 갱신
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
