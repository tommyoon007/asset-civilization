/* 자산 문명 — 서비스 워커 (오프라인 실행 + PWA 설치 지원) */
const VERSION = "assetciv-1798220934";
// 단계 영상 — 현재 열려 있는 단계의 MP4 (배포 때 ART 토큰이 갱신된다)
const ART = "assetciv-1798220934";
const VIDEOS = [
  "./assets/videos/stage-01-1.mp4?v=" + ART,
  "./assets/videos/stage-01-2.mp4?v=" + ART,
  "./assets/videos/stage-01-3.mp4?v=" + ART,
  "./assets/videos/stage-01-4.mp4?v=" + ART,
  "./assets/videos/stage-01-5.mp4?v=" + ART,
  "./assets/videos/stage-01-6.mp4?v=" + ART,
  "./assets/videos/stage-01-7.mp4?v=" + ART,
  "./assets/videos/stage-01-8.mp4?v=" + ART,
  "./assets/videos/stage-01-9.mp4?v=" + ART,
  "./assets/videos/stage-01.mp4?v=" + ART,
  "./assets/videos/stage-02-1.mp4?v=" + ART,
  "./assets/videos/stage-02-2.mp4?v=" + ART,
  "./assets/videos/stage-02-3.mp4?v=" + ART,
  "./assets/videos/stage-02-4.mp4?v=" + ART,
  "./assets/videos/stage-02-5.mp4?v=" + ART,
  "./assets/videos/stage-02-6.mp4?v=" + ART,
  "./assets/videos/stage-02-7.mp4?v=" + ART,
  "./assets/videos/stage-02-8.mp4?v=" + ART,
  "./assets/videos/stage-02-9.mp4?v=" + ART,
  "./assets/videos/stage-02.mp4?v=" + ART,
  "./assets/videos/stage-03-1.mp4?v=" + ART,
  "./assets/videos/stage-03-2.mp4?v=" + ART,
  "./assets/videos/stage-03-3.mp4?v=" + ART,
  "./assets/videos/stage-03-4.mp4?v=" + ART,
  "./assets/videos/stage-03-5.mp4?v=" + ART,
  "./assets/videos/stage-03-6.mp4?v=" + ART,
  "./assets/videos/stage-03-7.mp4?v=" + ART,
  "./assets/videos/stage-03-8.mp4?v=" + ART,
  "./assets/videos/stage-03-9.mp4?v=" + ART,
  "./assets/videos/stage-03.mp4?v=" + ART,
  "./assets/videos/stage-04-1.mp4?v=" + ART,
  "./assets/videos/stage-04-2.mp4?v=" + ART,
  "./assets/videos/stage-04-3.mp4?v=" + ART,
  "./assets/videos/stage-04-4.mp4?v=" + ART,
  "./assets/videos/stage-04-5.mp4?v=" + ART,
  "./assets/videos/stage-04-6.mp4?v=" + ART,
  "./assets/videos/stage-04-7.mp4?v=" + ART,
  "./assets/videos/stage-04-8.mp4?v=" + ART,
  "./assets/videos/stage-04-9.mp4?v=" + ART,
  "./assets/videos/stage-04.mp4?v=" + ART,
  "./assets/videos/stage-05-1.mp4?v=" + ART,
  "./assets/videos/stage-05-2.mp4?v=" + ART,
  "./assets/videos/stage-05-3.mp4?v=" + ART,
  "./assets/videos/stage-05-4.mp4?v=" + ART,
  "./assets/videos/stage-05-5.mp4?v=" + ART,
  "./assets/videos/stage-05-6.mp4?v=" + ART,
  "./assets/videos/stage-05-7.mp4?v=" + ART,
  "./assets/videos/stage-05-8.mp4?v=" + ART,
  "./assets/videos/stage-05-9.mp4?v=" + ART,
  "./assets/videos/stage-05.mp4?v=" + ART,
  "./assets/videos/stage-06-1.mp4?v=" + ART,
  "./assets/videos/stage-06-2.mp4?v=" + ART,
  "./assets/videos/stage-06-3.mp4?v=" + ART,
  "./assets/videos/stage-06-4.mp4?v=" + ART,
  "./assets/videos/stage-06-5.mp4?v=" + ART,
  "./assets/videos/stage-06-6.mp4?v=" + ART,
  "./assets/videos/stage-06-7.mp4?v=" + ART,
  "./assets/videos/stage-06-8.mp4?v=" + ART,
  "./assets/videos/stage-06-9.mp4?v=" + ART,
  "./assets/videos/stage-06.mp4?v=" + ART,
  "./assets/videos/stage-07-1.mp4?v=" + ART,
  "./assets/videos/stage-07-2.mp4?v=" + ART,
  "./assets/videos/stage-07-3.mp4?v=" + ART,
  "./assets/videos/stage-07-4.mp4?v=" + ART,
  "./assets/videos/stage-07-5.mp4?v=" + ART,
  "./assets/videos/stage-07-6.mp4?v=" + ART,
  "./assets/videos/stage-07-7.mp4?v=" + ART,
  "./assets/videos/stage-07-8.mp4?v=" + ART,
  "./assets/videos/stage-07-9.mp4?v=" + ART,
  "./assets/videos/stage-07.mp4?v=" + ART,
  "./assets/videos/stage-08-1.mp4?v=" + ART,
  "./assets/videos/stage-08-2.mp4?v=" + ART,
  "./assets/videos/stage-08-3.mp4?v=" + ART,
  "./assets/videos/stage-08-4.mp4?v=" + ART,
  "./assets/videos/stage-08-5.mp4?v=" + ART,
  "./assets/videos/stage-08-6.mp4?v=" + ART,
  "./assets/videos/stage-08-7.mp4?v=" + ART,
  "./assets/videos/stage-08-8.mp4?v=" + ART,
  "./assets/videos/stage-08-9.mp4?v=" + ART,
  "./assets/videos/stage-08.mp4?v=" + ART,
  "./assets/videos/stage-09.mp4?v=" + ART,
  "./assets/videos/stage-09-2.mp4?v=" + ART,
  "./assets/videos/stage-09-1.mp4?v=" + ART,
  "./assets/videos/stage-09-3.mp4?v=" + ART,
  "./assets/videos/stage-09-4.mp4?v=" + ART,
  "./assets/videos/stage-09-5.mp4?v=" + ART,
  "./assets/videos/stage-10.mp4?v=" + ART
];
// 단계별 건물 그림 — 기본 3장(-1 착공 · -2 증축 · 완공), 1~18단계 -1~-9 + 완공 10장(7~12단계는 2026-12-20, 13~14단계는 2026-12-25, 15~18단계는 2026-12-25 추가)
const STAGES = Array.from({ length: 18 }, (_, i) => String(i + 1).padStart(2, "0"))
  .reduce((acc, n) => acc.concat([
    "./assets/stages/stage-" + n + "-1.webp",
    "./assets/stages/stage-" + n + "-2.webp",
    "./assets/stages/stage-" + n + ".webp"
  ]), [])
  .concat([
    "./assets/stages/stage-01-3.webp",
    "./assets/stages/stage-01-4.webp",
    "./assets/stages/stage-01-5.webp",
    "./assets/stages/stage-01-6.webp",
    "./assets/stages/stage-01-7.webp",
    "./assets/stages/stage-01-8.webp",
    "./assets/stages/stage-01-9.webp",
    "./assets/stages/stage-02-3.webp",
    "./assets/stages/stage-02-4.webp",
    "./assets/stages/stage-02-5.webp",
    "./assets/stages/stage-02-6.webp",
    "./assets/stages/stage-02-7.webp",
    "./assets/stages/stage-02-8.webp",
    "./assets/stages/stage-02-9.webp",
    "./assets/stages/stage-03-3.webp",
    "./assets/stages/stage-03-4.webp",
    "./assets/stages/stage-03-5.webp",
    "./assets/stages/stage-03-6.webp",
    "./assets/stages/stage-03-7.webp",
    "./assets/stages/stage-03-8.webp",
    "./assets/stages/stage-03-9.webp",
    "./assets/stages/stage-04-3.webp",
    "./assets/stages/stage-04-4.webp",
    "./assets/stages/stage-04-5.webp",
    "./assets/stages/stage-04-6.webp",
    "./assets/stages/stage-04-7.webp",
    "./assets/stages/stage-04-8.webp",
    "./assets/stages/stage-04-9.webp",
    "./assets/stages/stage-05-3.webp",
    "./assets/stages/stage-05-4.webp",
    "./assets/stages/stage-05-5.webp",
    "./assets/stages/stage-05-6.webp",
    "./assets/stages/stage-05-7.webp",
    "./assets/stages/stage-05-8.webp",
    "./assets/stages/stage-05-9.webp",
    "./assets/stages/stage-06-3.webp",
    "./assets/stages/stage-06-4.webp",
    "./assets/stages/stage-06-5.webp",
    "./assets/stages/stage-06-6.webp",
    "./assets/stages/stage-06-7.webp",
    "./assets/stages/stage-06-8.webp",
    "./assets/stages/stage-06-9.webp",
    "./assets/stages/stage-07-3.webp",
    "./assets/stages/stage-07-4.webp",
    "./assets/stages/stage-07-5.webp",
    "./assets/stages/stage-07-6.webp",
    "./assets/stages/stage-07-7.webp",
    "./assets/stages/stage-07-8.webp",
    "./assets/stages/stage-07-9.webp",
    "./assets/stages/stage-08-3.webp",
    "./assets/stages/stage-08-4.webp",
    "./assets/stages/stage-08-5.webp",
    "./assets/stages/stage-08-6.webp",
    "./assets/stages/stage-08-7.webp",
    "./assets/stages/stage-08-8.webp",
    "./assets/stages/stage-08-9.webp",
    "./assets/stages/stage-09-3.webp",
    "./assets/stages/stage-09-4.webp",
    "./assets/stages/stage-09-5.webp",
    "./assets/stages/stage-09-6.webp",
    "./assets/stages/stage-09-7.webp",
    "./assets/stages/stage-09-8.webp",
    "./assets/stages/stage-09-9.webp",
    "./assets/stages/stage-10-3.webp",
    "./assets/stages/stage-10-4.webp",
    "./assets/stages/stage-10-5.webp",
    "./assets/stages/stage-10-6.webp",
    "./assets/stages/stage-10-7.webp",
    "./assets/stages/stage-10-8.webp",
    "./assets/stages/stage-10-9.webp",
    "./assets/stages/stage-11-3.webp",
    "./assets/stages/stage-11-4.webp",
    "./assets/stages/stage-11-5.webp",
    "./assets/stages/stage-11-6.webp",
    "./assets/stages/stage-11-7.webp",
    "./assets/stages/stage-11-8.webp",
    "./assets/stages/stage-11-9.webp",
    "./assets/stages/stage-12-3.webp",
    "./assets/stages/stage-12-4.webp",
    "./assets/stages/stage-12-5.webp",
    "./assets/stages/stage-12-6.webp",
    "./assets/stages/stage-12-7.webp",
    "./assets/stages/stage-12-8.webp",
    "./assets/stages/stage-12-9.webp",
    "./assets/stages/stage-13-3.webp",
    "./assets/stages/stage-13-4.webp",
    "./assets/stages/stage-13-5.webp",
    "./assets/stages/stage-13-6.webp",
    "./assets/stages/stage-13-7.webp",
    "./assets/stages/stage-13-8.webp",
    "./assets/stages/stage-13-9.webp",
    "./assets/stages/stage-14-3.webp",
    "./assets/stages/stage-14-4.webp",
    "./assets/stages/stage-14-5.webp",
    "./assets/stages/stage-14-6.webp",
    "./assets/stages/stage-14-7.webp",
    "./assets/stages/stage-14-8.webp",
    "./assets/stages/stage-14-9.webp",
    "./assets/stages/stage-15-3.webp",
    "./assets/stages/stage-15-4.webp",
    "./assets/stages/stage-15-5.webp",
    "./assets/stages/stage-15-6.webp",
    "./assets/stages/stage-15-7.webp",
    "./assets/stages/stage-15-8.webp",
    "./assets/stages/stage-15-9.webp",
    "./assets/stages/stage-16-3.webp",
    "./assets/stages/stage-16-4.webp",
    "./assets/stages/stage-16-5.webp",
    "./assets/stages/stage-16-6.webp",
    "./assets/stages/stage-16-7.webp",
    "./assets/stages/stage-16-8.webp",
    "./assets/stages/stage-16-9.webp",
    "./assets/stages/stage-17-3.webp",
    "./assets/stages/stage-17-4.webp",
    "./assets/stages/stage-17-5.webp",
    "./assets/stages/stage-17-6.webp",
    "./assets/stages/stage-17-7.webp",
    "./assets/stages/stage-17-8.webp",
    "./assets/stages/stage-17-9.webp",
    "./assets/stages/stage-18-3.webp",
    "./assets/stages/stage-18-4.webp",
    "./assets/stages/stage-18-5.webp",
    "./assets/stages/stage-18-6.webp",
    "./assets/stages/stage-18-7.webp",
    "./assets/stages/stage-18-8.webp",
    "./assets/stages/stage-18-9.webp"
  ]);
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
].concat(STAGES);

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
  // 단계 영상은 설치를 막지 않도록 백그라운드로 받아 둔다(오프라인에서도 재생)
  caches.open(VERSION).then((cache) => {
    VIDEOS.forEach((u) => {
      cache.match(u).then((hit) => {
        if (hit) return null;
        return fetch(u).then((res) => (res && res.ok ? cache.put(u, res) : null)).catch(() => null);
      }).catch(() => null);
    });
  }).catch(() => null);
});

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

  // 정적 자원: 캐시 우선 + 백그라운드 갱신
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
