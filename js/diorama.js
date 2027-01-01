/* =========================================================================
   자산 문명 — diorama.js
   그림 밀착형 모션 엔진 — "그림 속의 사물이 직접 살아 움직인다"

   · 배경: assets/stages/stage-XX.webp 를 프레임 안에 온전히(contain) 넣고,
           아주 미세한 숨쉬기 줌(±0.5%)과 패럴랙스만 준다. 바깥 여백은 같은
           그림을 크게 흐린 배경으로 채워 이음새가 보이지 않게 한다.

   · 건물의 성장: 단계 안 진행률(p)에 따라 그림 자체를 세분화해 바꾼다.
           p < 0.33        → stage-XX-1.webp  (초기 착공)
           0.33 ≤ p < 0.66 → stage-XX-2.webp  (중간 증축)
           p ≥ 0.66        → stage-XX.webp    (완공, 예전의 -3)
           6단계는 단계별 장수(STEPS)만큼 p를 등분해 -1, -2, -3 … 완공 순으로 보여 준다.
           반투명 안개·비계 격자·수직 클리핑 덮개는 쓰지 않는다(2026-11-28 제거).

   · 모션은 오직 그림 안에서, 그림의 좌표에 붙여서만 움직인다.
       1) 하늘(상단): 그림 구름톤에 맞춘 아주 옅은 구름/안개 드리프트 + 빛내림
       2) 수면: 실제 물·바다·분수가 있는 좌표에만 수평 물결 리플과 반짝임
       3) 핫스팟: 그림 속 모닥불·굴뚝·창문·가로등·네온·분수·돔·터빈 좌표에
          불티 · 연기 · 불빛 호흡 · 물보라 · 유리 반사 · 날개 회전을 붙인다
       4) 사람: 그림 속 길·광장·부두 범위 안에서만 아주 작은 실루엣이 지나간다
       5) 마지막에 시네마틱 햇살/색감 펄스를 아주 옅게 얹는다
   ========================================================================= */
(function () {
  "use strict";
  const CIV = (window.CIV = window.CIV || {});

  const DIR = "assets/stages/";
  const ART = "assetciv-1798220934";        // 그림·스크립트 캐시 무효화 토큰 (배포 때 갱신)
  const VID_DIR = "assets/videos/";     // 같은 단계를 실제 영상(MP4)으로 재생 (2026-11-28 추가)

  /* =======================================================================
     단계별 영상 자산 — Flow(Veo 3.1 Lite)로 만든 8초 클립을 4:3으로 잘라
     7초 무한 반복본으로 넣었다. 여기 목록에 없는 단계·변형은 지금처럼
     webp 그림을 그대로 쓴다(그림이 먼저 뜨고, 영상은 준비되면 이어받는다).
       3장 단계: 1 = 착공(-1) · 2 = 증축(-2) · 3 = 완공(-3, 접미사 없음)
       10장 단계: 1~9 = -1 … -9 · 10 = 완공(접미사 없음)
     ======================================================================= */
  const VIDS = {
    1: { 1: "stage-01-1.mp4", 2: "stage-01-2.mp4", 3: "stage-01-3.mp4", 4: "stage-01-4.mp4", 5: "stage-01-5.mp4", 6: "stage-01-6.mp4", 7: "stage-01-7.mp4", 8: "stage-01-8.mp4", 9: "stage-01-9.mp4", 10: "stage-01.mp4" },
    2: { 1: "stage-02-1.mp4", 2: "stage-02-2.mp4", 3: "stage-02-3.mp4", 4: "stage-02-4.mp4", 5: "stage-02-5.mp4", 6: "stage-02-6.mp4", 7: "stage-02-7.mp4", 8: "stage-02-8.mp4", 9: "stage-02-9.mp4", 10: "stage-02.mp4" },
    3: { 1: "stage-03-1.mp4", 2: "stage-03-2.mp4", 3: "stage-03-3.mp4", 4: "stage-03-4.mp4", 5: "stage-03-5.mp4", 6: "stage-03-6.mp4", 7: "stage-03-7.mp4", 8: "stage-03-8.mp4", 9: "stage-03-9.mp4", 10: "stage-03.mp4" },
    4: { 1: "stage-04-1.mp4", 2: "stage-04-2.mp4", 3: "stage-04-3.mp4", 4: "stage-04-4.mp4", 5: "stage-04-5.mp4", 6: "stage-04-6.mp4", 7: "stage-04-7.mp4", 8: "stage-04-8.mp4", 9: "stage-04-9.mp4", 10: "stage-04.mp4" },
    6: { 1: "stage-06-1.mp4", 2: "stage-06-2.mp4", 3: "stage-06-3.mp4", 4: "stage-06-4.mp4", 5: "stage-06-5.mp4", 6: "stage-06-6.mp4", 7: "stage-06-7.mp4", 8: "stage-06-8.mp4", 9: "stage-06-9.mp4", 10: "stage-06.mp4" },
    9: { 1: "stage-09-1.mp4", 2: "stage-09-2.mp4", 3: "stage-09-3.mp4", 4: "stage-09-4.mp4", 5: "stage-09-5.mp4", 6: "stage-09-6.mp4", 7: "stage-09-7.mp4", 8: "stage-09-8.mp4", 9: "stage-09-9.mp4", 10: "stage-09.mp4" },
    10: { 1: "stage-10-1.mp4", 2: "stage-10-2.mp4", 3: "stage-10-3.mp4", 4: "stage-10-4.mp4", 5: "stage-10-5.mp4", 6: "stage-10-6.mp4", 7: "stage-10-7.mp4", 8: "stage-10-8.mp4", 9: "stage-10-9.mp4", 10: "stage-10.mp4" },
    11: { 1: "stage-11-1.mp4", 2: "stage-11-2.mp4", 3: "stage-11-3.mp4", 4: "stage-11-4.mp4", 5: "stage-11-5.mp4", 6: "stage-11-6.mp4", 7: "stage-11-7.mp4", 8: "stage-11-8.mp4", 9: "stage-11-9.mp4", 10: "stage-11.mp4" },
    12: { 1: "stage-12-1.mp4", 2: "stage-12-2.mp4", 3: "stage-12-3.mp4", 4: "stage-12-4.mp4", 5: "stage-12-5.mp4", 6: "stage-12-6.mp4", 7: "stage-12-7.mp4", 8: "stage-12-8.mp4", 9: "stage-12-9.mp4", 10: "stage-12.mp4" },
    13: { 1: "stage-13-1.mp4", 2: "stage-13-2.mp4" },
    5: { 1: "stage-05-1.mp4", 2: "stage-05-2.mp4", 3: "stage-05-3.mp4", 4: "stage-05-4.mp4", 5: "stage-05-5.mp4", 6: "stage-05-6.mp4", 7: "stage-05-7.mp4", 8: "stage-05-8.mp4", 9: "stage-05-9.mp4", 10: "stage-05.mp4" },
    7: { 1: "stage-07-1.mp4", 2: "stage-07-2.mp4", 3: "stage-07-3.mp4", 4: "stage-07-4.mp4", 5: "stage-07-5.mp4", 6: "stage-07-6.mp4", 7: "stage-07-7.mp4", 8: "stage-07-8.mp4", 9: "stage-07-9.mp4", 10: "stage-07.mp4" },
    8: { 1: "stage-08-1.mp4", 2: "stage-08-2.mp4", 3: "stage-08-3.mp4", 4: "stage-08-4.mp4", 5: "stage-08-5.mp4", 6: "stage-08-6.mp4", 7: "stage-08-7.mp4", 8: "stage-08-8.mp4", 9: "stage-08-9.mp4", 10: "stage-08.mp4" },
  };
  /* 단계별 그림 장수 — 기본 3장(-1 착공 · -2 증축 · 완공).
     6단계는 -1~-9 + 완공 10장으로 완성됐다(2026-12-01).
     1단계도 -1~-9 + 완공 10장이 갖춰져 10등분 재생으로 켰다(2026-12-04).
     2단계도 -1~-9 + 완공 10장이 갖춰져 10등분 재생으로 켰다(2026-12-05).
     3단계도 -1~-9 + 완공 10장·영상 10편이 갖춰져 10등분 재생으로 켰다(2026-12-13).
     4단계도 -1~-9 + 완공 10장·영상 10편이 갖춰져 10등분 재생으로 켰다(2026-12-15).
     5단계도 -1~-9 + 완공 10장·영상 10편이 갖춰져 10등분 재생으로 켰다(2026-12-19).
     7단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-20, 2026-12-22 영상 07-1·07-2·완공 07·07-6·07-7 추가, 2026-12-24 07-8·07-9 추가로 10편 완성).
     8단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-20, 2026-12-24 영상 08-3·08-4·08-5 추가, 2026-12-25 08-1·08-2·08-6·08-7·08-8 추가, 2026-12-26 08-9·완공 08 추가로 10편 완성).
    9단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-20, 영상 09-1·09-2는 슬롯 1·2, 완공 09는 슬롯 10에 맞춰 재생, 2026-12-26 09-3·09-4·09-5 추가, 2026-12-26 09-6~09-9 추가로 10편 완성).
    10단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-20, 완공 영상 10은 슬롯 10에 맞춰 재생, 2026-12-26 10-1 추가, 2026-12-27 10-2~10-6 추가, 2026-12-29 10-7~10-9 추가로 10편 완성).
    11단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-20, 2026-12-29 영상 11-1·11-2 추가, 2026-12-30 11-3~11-7 추가, 2026-12-31 11-8·11-9·완공 11 추가로 10편 완성).
    12단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-20, 2026-12-31 영상 12-1·12-2 추가, 2027-01-01 12-3~12-7 추가, 2027-01-01 저녁 12-8·12-9·완공 12 추가로 10편 완성).
    13·14단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-25, 13단계는 2027-01-01 저녁 영상 13-1·13-2 추가 — 2/10, 14단계 영상은 아직 없음).
    15~18단계도 정지 그림 -1~-9 + 완공 10장이 갖춰져 10등분으로 켰다(2026-12-25, 영상은 아직 없음 — 정지 일러스트 180/180 완판). */
  const STEPS = { 1: 10, 2: 10, 3: 10, 4: 10, 5: 10, 6: 10, 7: 10, 8: 10, 9: 10, 10: 10, 11: 10, 12: 10, 13: 10, 14: 10, 15: 10, 16: 10, 17: 10, 18: 10 };
  const VIDEO_EL = {};          // k → <video> (지금 살아 있는 요소만)
  /* 영상 디코더 상한 — 2026-12-26 누적 버그 수정.
     예전에는 단계·변형이 바뀔 때마다 <video> 를 새로 만들어 body 에 붙이고
     일시정지·제거를 하지 않았다. 시뮬레이션을 돌리면 10~27개가 넘는 H.264
     디코더가 동시에 살아남아 안드로이드 GPU/CPU 가 버벅였다.
     이제 화면에 그려 쓰는 최근 몇 개만 재생하고, 나머지는 곧바로 일시정지,
     한참 안 쓴 요소는 src 를 비우고 DOM 에서 들어낸다. */
  const VID_MAX_PLAY = 3;       // 동시에 재생 상태로 둘 최대 개수 (화면 2개 + 여유 1)
  const VID_IDLE_MS = 300;      // 마지막으로 그려 쓴 뒤 이 시간이 지나면 일시정지
  const VID_CACHE_MAX = 4;      // 살려 둘 <video> 요소 상한
  const VID_EVICT_MS = 6000;    // 한참 안 쓴 요소는 들어낸다
  const VIDEO_REC = {};         // k → { el, lastUsed, seq, n, v }
  let vidSeq = 0;               // 사용 순번 (같은 ms 에 겹쳐도 순서가 분명하게)
  let heldFrames = 0;           // 새 그림·영상을 기다리며 직전 프레임을 유지한 횟수 (검증용)

  function stepsOf(n) { return STEPS[n] || VARS; }
  function lastV(n) { return stepsOf(n); }   // 마지막 변형 = 완공(접미사 없음)

  function hasVideo(n, v) {
    const set = VIDS[n];
    return !!(set && set[v || lastV(n)]);
  }

  /* <video muted loop playsinline poster> 를 만들어 화면 밖에 두고,
     캔버스에 drawImage로 그린다 — 그림과 완전히 같은 구도·좌표를 유지한다. */
  function stageVideo(n, v) {
    v = v || lastV(n);
    const set = VIDS[n];
    const file = set && set[v];
    if (!file) return null;
    const k = n * 10 + v;
    let el = VIDEO_EL[k];
    const rec = VIDEO_REC[k];
    if (el && rec) {
      rec.lastUsed = performance.now(); rec.seq = ++vidSeq;
      // 다시 끌어온 영상이 상한을 넘기게 되면, 밀려난 오래된 영상을 곧바로 멈춘다
      sweepVideos(performance.now());
      return el;
    }
    el = document.createElement("video");
    el.className = "civ-video";
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;
    el.autoplay = false;      // 재생은 play() 로만 — 안 쓰는 영상이 제멋대로 살아나지 않게
    el.playsInline = true;
    el.preload = "auto";
    el.setAttribute("muted", "");
    el.setAttribute("playsinline", "");
    el.setAttribute("webkit-playsinline", "");
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("tabindex", "-1");
    el.poster = url(n, v);
    const onReady = function () { if (vidActive(k)) play(el); };
    el.addEventListener("canplay", onReady);
    el.addEventListener("loadeddata", onReady);
    el.src = VID_DIR + file + "?v=" + ART;
    document.body.appendChild(el);
    VIDEO_EL[k] = el;
    VIDEO_REC[k] = { el: el, lastUsed: performance.now(), seq: ++vidSeq, n: n, v: v };
    // 새 영상을 재생하기 전에 자리를 먼저 비운다 — 동시 재생은 VID_MAX_PLAY 개까지
    sweepVideos(performance.now());
    play(el);
    return el;
  }

  /* 최근 VID_IDLE_MS 안에 그려 쓴 영상인가 — 이 안에 있는 것만 재생한다 */
  function vidWanted(k) {
    const rec = VIDEO_REC[k];
    return !!rec && performance.now() - rec.lastUsed <= VID_IDLE_MS;
  }

  /* 최근 사용 순위 — 0 이 가장 최근 */
  function vidRank(k) {
    const rec = VIDEO_REC[k];
    if (!rec) return 999;
    let rank = 0;
    for (const kk in VIDEO_REC) {
      if (kk === k) continue;
      if (VIDEO_REC[kk].seq > rec.seq) rank++;
    }
    return rank;
  }

  /* 지금 재생해도 되는 영상인가 — 방금 쓰였고 재생 상한(VID_MAX_PLAY) 안에 든 것만 */
  function vidActive(k) {
    if (!vidWanted(k)) return false;
    const rec = VIDEO_REC[k];
    return !!(rec && !rec.el._civDead && vidRank(k) < VID_MAX_PLAY);
  }

  function vidPause(el) {
    if (!el || el.paused) return;
    try { el.pause(); } catch (e) { /* ignore */ }
  }

  /* 요소를 완전히 들어낸다 — pause → src 해제 → load() 로 디코더·버퍼까지 반납 */
  function vidEvict(k) {
    const rec = VIDEO_REC[k];
    if (!rec) return;
    const el = rec.el;
    delete VIDEO_REC[k];
    if (VIDEO_EL[k] === el) delete VIDEO_EL[k];
    el._civDead = true;
    try {
      el.pause();
      el.removeAttribute("src");
      el.load();
    } catch (e) { /* ignore */ }
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  /* 안 쓰는 영상 일시정지 + 오래된 요소 정리. render() 와 새 영상 생성 때마다 부른다 */
  function sweepVideos(now) {
    const list = Object.keys(VIDEO_REC).map(function (k) { return { k: k, rec: VIDEO_REC[k] }; });
    list.sort(function (a, b) { return b.rec.seq - a.rec.seq; });
    for (let i = 0; i < list.length; i++) {
      const k = list[i].k, rec = list[i].rec;
      const idle = now - rec.lastUsed;
      if (i >= VID_MAX_PLAY || idle > VID_IDLE_MS) vidPause(rec.el);
      if (i >= VID_CACHE_MAX || idle > VID_EVICT_MS) vidEvict(k);
    }
  }

  /* 장면이 쓰는 영상을 바꿔 끼운다 — 키도 같이 기억해 둔다 */
  function attachVideo(scene, n, v) {
    const el = videoOf(n, v);
    scene.vid = el;
    scene.vidKey = el ? n * 10 + (v || lastV(n)) : 0;
    return el;
  }

  /* 이 장면이 지금 쓰는 영상을 '사용 중'으로 표시하고, 들어냈으면 다시 살린다 */
  function ensureVideo(scene) {
    if (!scene.vidKey) return;
    const live = VIDEO_EL[scene.vidKey];
    if (!scene.vid || scene.vid._civDead || live !== scene.vid) {
      attachVideo(scene, scene.stage, scene.imgV);
    }
    const rec = VIDEO_REC[scene.vidKey];
    if (rec) { rec.lastUsed = performance.now(); rec.seq = ++vidSeq; }
  }

  function play(el) {
    try {
      if (el.paused === false) return;
      const p = el.play();
      if (p && p.catch) p.catch(function () { /* 자동재생 차단 시 poster 유지 */ });
    } catch (e) { /* ignore */ }
  }

  /* 캔버스에 그려도 되는 영상 프레임인가 (2026-12-26 하얀 화면 버그 수정).
     readyState 2(HAVE_CURRENT_DATA)만 보고 그리면, 안드로이드에서는 첫 프레임이
     아직 디코드되기 전이라 빈 프레임이 번쩍 그려졌다. 실제 재생이 시작돼
     currentTime 이 흐른(첫 프레임 디코드 완료) 영상이고 readyState 가 3 이상일
     때만 그린다. 한 번 재생이 시작된 요소는 loop 으로 0에 되감긴 순간에도 인정한다. */
  function videoReady(el) {
    if (!el || el.readyState < 3 || !(el.videoWidth > 0)) return false;
    if (el.currentTime > 0) { el._civStarted = true; return true; }
    return el._civStarted === true;
  }

  /* 단계·변형에 맞는 영상 요소 (없으면 null) */
  function videoOf(n, v) { return stageVideo(n, v); }
  const IMGS = {};
  const TOTAL = 18;
  const VARS = 3;                       // 1=착공 / 2=증축 / 3=완공(-3은 접미사 없음)
  const V1 = 0.33, V2 = 0.66;           // 진행률 → 그림 변형 경계
  const VAR_FADE = 260;                 // 변형끼리 크로스페이드 (ms)
  const TAU = Math.PI * 2;

  /* =======================================================================
     모션 강도 (2026-11-28 "움직임이 거의 안 보인다" 피드백 반영)
     · 좌표·구도는 그림에 그대로 붙여 두고, 알파·폭·입자 크기만 끌어올린다.
     · 목표 알파 구간을 한곳에 모아 두어 나중에도 한 줄로 조절할 수 있다.
       water : 수면 물결·물비늘 (이전 0.09~0.13)
       glow  : 창·가로등·네온·장미창 불빛 호흡 (이전 0.08~0.29)
       smoke : 굴뚝·기관차·모닥불 연기·불티 (이전 0.15~0.20)
       ray   : 하늘 빛내림 (이전 0.026~0.052)
       cloud : 구름 알파 배율 (이전 1.0)
       gull  : 새 실루엣 크기 (이전 0.004~0.006)
     ======================================================================= */
  const PUNCH = {
    water: [0.35, 0.58],
    glow: [0.38, 0.78],
    smoke: [0.45, 0.72],
    ray: [0.070, 0.115],
    cloud: 1.9,
    gull: [0.0075, 0.0120]
  };
  function span(v, a, b, lo, hi) {
    const u = clamp((v - a) / (b - a), 0, 1);
    return lo + u * (hi - lo);
  }

  // 작은 화면에서는 입자 수를 줄인다
  const LOW = (function () {
    try {
      if (window.matchMedia && window.matchMedia("(max-width: 760px)").matches) return true;
      if ((navigator.hardwareConcurrency || 4) <= 4) return true;
    } catch (e) { /* ignore */ }
    return false;
  })();
  function q(n) { return LOW ? Math.max(1, Math.round(n * 0.6)) : n; }

  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function url(n, v) {
    v = v || lastV(n);
    return DIR + "stage-" + pad(n) + (v >= lastV(n) ? "" : "-" + v) + ".webp?v=" + ART;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* 진행률(0~1) → 건물 그림 변형 (1 착공 … 마지막 = 완공)
     · 장수 3장 단계: p 0.33 / 0.66 경계로 기존과 동일
     · 6단계처럼 10장 단계: p를 10등분해 -1 … -9, p=1에서 완공 */
  function variantOf(p, n) {
    const k = stepsOf(n || 0);
    if (k <= 3) return p >= V2 ? 3 : p >= V1 ? 2 : 1;
    const idx = Math.floor(clamp(Number(p), 0, 1) * k);
    return Math.max(1, Math.min(k, idx + 1));
  }

  function stageImg(n, v) {
    v = v || lastV(n);
    const k = n * 10 + v;
    if (!IMGS[k]) {
      const im = new Image();
      im.decoding = "async";
      im.src = url(n, v);
      IMGS[k] = im;
    }
    return IMGS[k];
  }

  /* 단계의 세 변형을 모두 미리 받아 둔다 — -1 ↔ -2 ↔ -3 전환에서 깜빡임 없이 */
  function loadVariants(n) {
    for (let v = 1; v <= stepsOf(n); v++) stageImg(n, v);
  }

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- 시대 구분 (호환용) ---------- */
  function eraOf(stage) {
    if (stage <= 9) return "ancient";
    if (stage <= 14) return "steam";
    return "future";
  }

  /* =======================================================================
     단계별 장면 데이터
     · 모든 좌표는 그림 기준 0~1 (x는 가로, y는 세로). 그림이 프레임에
       맞춰 늘어나도 좌표가 그림에 그대로 붙어 있으므로 모션이 어긋나지 않는다.
     · sky   : 하늘로 취급할 아래 경계 (구름·빛내림을 여기까지만)
     · sun   : 빛이 들어오는 방향 (그림 속 해 위치)
     · water : 실제 물 영역 [x0,y0,x1,y1] + 가려진 구간(excl)
     · hots  : 그림 속 사물 좌표에 붙는 모션
     · lanes : 그림 속 길·광장 구간 ([a]→[b]) — 아주 작은 실루엣만 지나감
     ======================================================================= */
  const SC = {
    /* 1 — 원시 부족의 모닥불 캠프 */
    1: {
      sky: 0.34, sun: [0.78, 0.03], rays: 6,
      water: [],
      hots: [
        { k: "fire", x: 0.530, y: 0.775, r: 0.026 },
        { k: "smoke", x: 0.520, y: 0.758, len: 0.235, dx: -0.045, w: 0.012, a: 0.15, sp: 0.000034, n: 5 },
        { k: "gull", n: 3, y: 0.075 }
      ],
      lanes: [{ a: [0.14, 0.868], b: [0.58, 0.824], n: 2, h: [0.020, 0.024] }],
      fig: "#5b4433", motes: 16, clouds: 4, cloudA: 0.10
    },
    /* 2 — 개울가 텐트 마을 */
    2: {
      sky: 0.34, sun: [0.07, 0.03], rays: 5,
      water: [
        { r: [0.000, 0.578, 0.155, 0.700], rows: 4, amp: 0.09 },
        { r: [0.045, 0.676, 0.215, 0.800], rows: 4, amp: 0.10 },
        { r: [0.155, 0.800, 0.470, 0.995], rows: 6, amp: 0.11 }
      ],
      hots: [
        { k: "fire", x: 0.500, y: 0.677, r: 0.016 },
        { k: "smoke", x: 0.497, y: 0.664, len: 0.195, dx: 0.012, w: 0.010, a: 0.13, sp: 0.000036, n: 4 },
        { k: "gull", n: 2, y: 0.085 }
      ],
      lanes: [{ a: [0.06, 0.755], b: [0.55, 0.722], n: 2, h: [0.019, 0.023] }],
      fig: "#57422f", motes: 14, clouds: 5, cloudA: 0.11
    },
    /* 3 — 초가 마을 */
    3: {
      sky: 0.34, sun: [0.22, 0.03], rays: 6,
      water: [],
      hots: [{ k: "gull", n: 2, y: 0.09 }],
      lanes: [{ a: [0.05, 0.822], b: [0.95, 0.800], n: 3, h: [0.019, 0.023] }],
      fig: "#5a4a35", motes: 18, clouds: 5, cloudA: 0.11
    },
    /* 4 — 풍차 마을 광장 */
    4: {
      sky: 0.34, sun: [0.82, 0.03], rays: 6,
      water: [{ r: [0.000, 0.545, 0.075, 0.625], rows: 3, amp: 0.06 }],
      hots: [
        { k: "spin", x: 0.4956, y: 0.2506, r: 0.116, n: 4, a0: -0.626, spd: 0.50, col: "246,238,220", a: 0.10 },
        { k: "smoke", x: 0.895, y: 0.318, len: 0.170, dx: 0.045, w: 0.010, a: 0.12, sp: 0.000030, n: 4 },
        { k: "smoke", x: 0.225, y: 0.603, len: 0.135, dx: 0.030, w: 0.009, a: 0.10, sp: 0.000032, n: 3 },
        { k: "gull", n: 2, y: 0.095 }
      ],
      lanes: [{ a: [0.06, 0.905], b: [0.94, 0.880], n: 3, h: [0.020, 0.025] }],
      fig: "#55483a", motes: 16, clouds: 4, cloudA: 0.10
    },
    /* 5 — 언덕 요새와 호수 */
    5: {
      sky: 0.34, sun: [0.86, 0.03], rays: 6,
      water: [
        { r: [0.000, 0.607, 0.212, 0.772], rows: 5, amp: 0.09 },
        { r: [0.000, 0.787, 0.148, 0.850], rows: 3, amp: 0.08 }
      ],
      hots: [
        { k: "boat", x0: 0.035, x1: 0.185, y: 0.742, h: 0.013, sp: 0.0000075, kind: "canoe" },
        { k: "gull", n: 3, y: 0.085 }
      ],
      lanes: [{ a: [0.50, 0.706], b: [0.30, 0.882], n: 2, h: [0.019, 0.023] }],
      fig: "#5a4732", motes: 14, clouds: 5, cloudA: 0.10
    },
    /* 6 — 그리스 신전과 분수 */
    6: {
      sky: 0.34, sun: [0.12, 0.03], rays: 6,
      water: [{ r: [0.655, 0.843, 0.885, 0.888], rows: 3, amp: 0.11 }],
      hots: [
        { k: "spray", x: 0.807, y: 0.716, r: 0.010, base: [0.672, 0.862, 0.876, 0.876], n: 22, arc: 0.012 },
        { k: "gull", n: 3, y: 0.075 }
      ],
      lanes: [{ a: [0.10, 0.930], b: [0.94, 0.902], n: 3, h: [0.021, 0.026] }],
      fig: "#6d5f49", motes: 14, clouds: 5, cloudA: 0.10
    },
    /* 7 — 로마 포로와 대분수 */
    7: {
      sky: 0.34, sun: [0.86, 0.03], rays: 6,
      water: [{ r: [0.672, 0.755, 0.905, 0.800], rows: 4, amp: 0.11 }],
      hots: [
        { k: "spray", x: 0.830, y: 0.582, r: 0.012, base: [0.690, 0.780, 0.912, 0.788], n: 26, arc: 0.016 },
        { k: "spray", x: 0.830, y: 0.648, r: 0.008, base: [0.742, 0.772, 0.902, 0.778], n: 14, arc: 0.008 },
        { k: "gull", n: 2, y: 0.08 }
      ],
      lanes: [{ a: [0.04, 0.930], b: [0.96, 0.908], n: 3, h: [0.022, 0.027] }],
      fig: "#6a5a44", motes: 14, clouds: 5, cloudA: 0.10
    },
    /* 8 — 성과 해자 */
    8: {
      sky: 0.34, sun: [0.09, 0.03], rays: 6,
      water: [
        { r: [0.218, 0.700, 0.300, 0.790], rows: 4, amp: 0.08 },
        { r: [0.290, 0.757, 0.955, 0.808], rows: 6, amp: 0.09 }
      ],
      hots: [
        { k: "boat", x0: 0.44, x1: 0.80, y: 0.792, h: 0.013, sp: 0.0000065, kind: "skiff" },
        { k: "gull", n: 2, y: 0.09 }
      ],
      lanes: [{ a: [0.08, 0.918], b: [0.58, 0.878], n: 2, h: [0.021, 0.026] }],
      fig: "#54483a", motes: 12, clouds: 5, cloudA: 0.10
    },
    /* 9 — 르네상스 대성당 */
    9: {
      sky: 0.34, sun: [0.90, 0.03], rays: 6,
      water: [],
      hots: [
        { k: "glow", x: 0.411, y: 0.534, r: 0.034, col: "255,196,128", per: 7800, a: 0.20 },
        { k: "glow", x: 0.486, y: 0.527, r: 0.016, col: "255,196,128", per: 9400, a: 0.10, ph: 1.7 },
        { k: "glow", x: 0.398, y: 0.640, r: 0.018, col: "255,206,150", per: 8600, a: 0.13, ph: 3.1 },
        { k: "gull", n: 4, y: 0.07 }
      ],
      lanes: [{ a: [0.05, 0.945], b: [0.95, 0.918], n: 3, h: [0.022, 0.027] }],
      fig: "#4f4638", motes: 16, clouds: 4, cloudA: 0.09
    },
    /* 10 — 항구와 범선 */
    10: {
      sky: 0.34, sun: [0.08, 0.03], rays: 6,
      water: [
        { r: [0.000, 0.583, 0.335, 0.795], rows: 6, amp: 0.11, excl: [[0.016, 0.610, 0.305, 0.706]] }
      ],
      hots: [
        { k: "boat", x0: 0.06, x1: 0.30, y: 0.752, h: 0.014, sp: 0.0000070, kind: "row" },
        { k: "gull", n: 2, y: 0.13 },
        { k: "glow", x: 0.073, y: 0.545, r: 0.014, col: "255,238,196", per: 6600, a: 0.10 }
      ],
      lanes: [{ a: [0.56, 0.908], b: [0.97, 0.884], n: 2, h: [0.022, 0.027] }],
      fig: "#4b4236", motes: 10, clouds: 4, cloudA: 0.10
    },
    /* 11 — 산업 혁명의 제분 공장 */
    11: {
      sky: 0.34, sun: [0.55, 0.03], rays: 5,
      water: [
        { r: [0.775, 0.720, 0.985, 0.932], rows: 5, amp: 0.09, excl: [[0.735, 0.795, 0.900, 1.000], [0.845, 0.795, 1.000, 0.952]] }
      ],
      hots: [
        { k: "smoke", x: 0.445, y: 0.278, len: 0.215, dx: -0.060, w: 0.014, a: 0.18, sp: 0.000030, n: 6, col: "228,230,234" },
        { k: "smoke", x: 0.755, y: 0.300, len: 0.165, dx: 0.018, w: 0.012, a: 0.15, sp: 0.000032, n: 5, col: "232,233,236" },
        { k: "glow", x: 0.355, y: 0.606, r: 0.017, col: "255,198,124", per: 5200, a: 0.15 },
        { k: "glow", x: 0.604, y: 0.596, r: 0.016, col: "255,186,112", per: 7100, a: 0.09, ph: 2.2 },
        { k: "gull", n: 3, y: 0.10 }
      ],
      lanes: [{ a: [0.03, 0.948], b: [0.56, 0.925], n: 2, h: [0.022, 0.026] }],
      fig: "#4a4238", motes: 10, clouds: 4, cloudA: 0.09
    },
    /* 12 — 영지와 기차역 */
    12: {
      sky: 0.34, sun: [0.09, 0.03], rays: 6,
      water: [],
      hots: [
        { k: "smoke", x: 0.818, y: 0.650, len: 0.235, dx: -0.050, w: 0.015, a: 0.20, sp: 0.000028, n: 6 },
        { k: "glow", x: 0.748, y: 0.516, r: 0.013, col: "255,206,140", per: 6200, a: 0.10 },
        { k: "glow", x: 0.632, y: 0.700, r: 0.015, col: "255,198,136", per: 7600, a: 0.08, ph: 1.2 },
        { k: "gull", n: 3, y: 0.085 }
      ],
      lanes: [{ a: [0.05, 0.938], b: [0.66, 0.892], n: 2, h: [0.022, 0.027] }],
      fig: "#514738", motes: 14, clouds: 5, cloudA: 0.11
    },
    /* 13 — 밤의 마천루 거리 */
    13: {
      sky: 0.46, sun: [0.16, 0.34], rays: 0,
      water: [],
      hots: [
        { k: "glow", x: 0.563, y: 0.322, r: 0.030, col: "255,112,186", per: 5400, a: 0.26 },
        { k: "glow", x: 0.516, y: 0.136, r: 0.040, col: "255,178,140", per: 6800, a: 0.18 },
        { k: "glow", x: 0.115, y: 0.735, r: 0.028, col: "255,206,148", per: 4600, a: 0.16 },
        { k: "glow", x: 0.845, y: 0.800, r: 0.028, col: "255,206,148", per: 5200, a: 0.15, ph: 2.0 },
        { k: "glow", x: 0.505, y: 0.418, r: 0.012, col: "255,224,168", per: 4200, a: 0.14, ph: 1.1 },
        { k: "glow", x: 0.541, y: 0.372, r: 0.010, col: "255,224,168", per: 5200, a: 0.12, ph: 2.6 },
        { k: "glow", x: 0.472, y: 0.470, r: 0.011, col: "255,214,160", per: 6400, a: 0.10, ph: 4.0 }
      ],
      lanes: [{ a: [0.05, 0.960], b: [0.95, 0.948], n: 3, h: [0.023, 0.029] }],
      fig: "#171c27", motes: 8, clouds: 3, cloudA: 0.07
    },
    /* 14 — 강변 현대 도시 */
    14: {
      sky: 0.34, sun: [0.88, 0.03], rays: 6,
      water: [{ r: [0.000, 0.738, 0.220, 0.845], rows: 5, amp: 0.10 }],
      hots: [{ k: "gull", n: 3, y: 0.10 }],
      lanes: [{ a: [0.10, 0.932], b: [0.95, 0.900], n: 3, h: [0.022, 0.027] }],
      fig: "#4c4f43", motes: 16, clouds: 5, cloudA: 0.10
    },
    /* 15 — 태양풍 도시 */
    15: {
      sky: 0.36, sun: [0.30, 0.03], rays: 6,
      water: [
        { r: [0.585, 0.815, 0.725, 0.900], rows: 3, amp: 0.09 },
        { r: [0.745, 0.816, 0.945, 0.905], rows: 4, amp: 0.09 }
      ],
      hots: [
        { k: "spin", x: 0.496, y: 0.172, r: 0.054, n: 3, a0: -1.36, spd: 2.9, col: "246,250,252", a: 0.13 },
        { k: "spin", x: 0.427, y: 0.428, r: 0.032, n: 3, a0: -1.10, spd: 2.5, col: "246,250,252", a: 0.10 },
        { k: "spin", x: 0.781, y: 0.307, r: 0.053, n: 3, a0: -1.62, spd: 2.7, col: "246,250,252", a: 0.12 },
        { k: "spin", x: 0.353, y: 0.530, r: 0.022, n: 3, a0: -1.30, spd: 2.3, col: "246,250,252", a: 0.09 },
        { k: "glow", x: 0.860, y: 0.262, r: 0.020, col: "198,246,255", per: 3600, a: 0.14 },
        { k: "glow", x: 0.125, y: 0.280, r: 0.014, col: "198,246,255", per: 4600, a: 0.10, ph: 1.9 },
        { k: "gull", n: 2, y: 0.09 }
      ],
      lanes: [{ a: [0.300, 0.958], b: [0.420, 0.824], n: 2, h: [0.021, 0.026] }],
      fig: "#3f4a3f", motes: 14, clouds: 4, cloudA: 0.10
    },
    /* 16 — 해질녘 우주항 */
    16: {
      sky: 0.70, sun: [0.962, 0.712], rays: 7,
      water: [
        { r: [0.050, 0.772, 0.270, 0.845], rows: 4, amp: 0.10, excl: [[0.020, 0.680, 0.078, 0.870]] },
        { r: [0.630, 0.745, 0.930, 0.860], rows: 5, amp: 0.11, excl: [[0.640, 0.745, 0.800, 0.800], [0.600, 0.780, 0.735, 0.872], [0.918, 0.740, 1.000, 0.872]] }
      ],
      hots: [
        { k: "glow", x: 0.415, y: 0.040, r: 0.014, col: "255,244,208", per: 4200, a: 0.22 },
        { k: "gull", n: 3, y: 0.22 }
      ],
      lanes: [{ a: [0.10, 0.952], b: [0.95, 0.928], n: 4, h: [0.020, 0.025] }],
      fig: "#5a5044", motes: 18, clouds: 4, cloudA: 0.10
    },
    /* 17 — 화성 식민지 돔 */
    17: {
      sky: 0.52, sun: [0.18, 0.30], rays: 5,
      water: [],
      hots: [
        { k: "glint", x: 0.564, y: 0.556, rx: 0.105, ry: 0.052, ang: -0.35, per: 11500, a: 0.13 },
        { k: "glint", x: 0.348, y: 0.592, rx: 0.070, ry: 0.036, ang: -0.35, per: 14000, a: 0.11, ph: 0.4 },
        { k: "glint", x: 0.756, y: 0.606, rx: 0.062, ry: 0.030, ang: -0.35, per: 13000, a: 0.10, ph: 0.7 },
        { k: "glow", x: 0.397, y: 0.443, r: 0.008, col: "255,148,110", per: 1900, a: 0.30 },
        { k: "glow", x: 0.465, y: 0.700, r: 0.012, col: "255,210,160", per: 7200, a: 0.12, ph: 2.4 },
        { k: "dust", n: 7, y0: 0.855, y1: 0.985 }
      ],
      lanes: [{ a: [0.05, 0.932], b: [0.95, 0.902], n: 3, h: [0.020, 0.025] }],
      fig: "#ded2c2", motes: 10, clouds: 3, cloudA: 0.08
    },
    /* 18 — 궤도 도시 */
    18: {
      sky: 0.58, sun: null, rays: 0,
      water: [],
      hots: [
        { k: "glow", x: 0.4855, y: 0.815, r: 0.034, col: "255,196,124", per: 6800, a: 0.24 },
        { k: "glow", x: 0.500, y: 0.142, r: 0.014, col: "236,246,255", per: 3600, a: 0.24 },
        { k: "glow", x: 0.190, y: 0.446, r: 0.042, col: "255,206,142", per: 8200, a: 0.09, ph: 0.2 },
        { k: "glow", x: 0.310, y: 0.444, r: 0.044, col: "255,206,142", per: 9200, a: 0.08, ph: 1.4 },
        { k: "glow", x: 0.620, y: 0.444, r: 0.044, col: "255,206,142", per: 8600, a: 0.08, ph: 2.8 },
        { k: "glow", x: 0.750, y: 0.440, r: 0.042, col: "255,206,142", per: 9800, a: 0.09, ph: 4.1 }
      ],
      lanes: [{ a: [0.05, 0.962], b: [0.95, 0.946], n: 4, h: [0.022, 0.027] }],
      fig: "#2a2f3d", motes: 8, clouds: 0, cloudA: 0
    }
  };

  /* ---------- 장면 데이터 구성 (단계 고정 시드) ---------- */
  function buildParts(stage) {
    const cfg = SC[stage] || SC[1];
    const r = mulberry(stage * 7919 + 137);
    const S = {
      cfg: cfg,
      water: [], glows: [], smokes: [], fires: [], sprays: [],
      spins: [], glints: [], boats: [], gulls: [], clouds: [], rays: [],
      walkers: [], motes: [], dust: []
    };

    // 물 — 영역마다 반짝임(glint) 입자를 뿌린다
    (cfg.water || []).forEach(function (w) {
      const x0 = w.r[0], y0 = w.r[1], x1 = w.r[2], y1 = w.r[3];
      const area = (x1 - x0) * (y1 - y0);
      const n = q(clamp(Math.round(area * 560), 4, 30));
      const gl = [];
      for (let i = 0; i < n; i++) {
        gl.push({
          x: x0 + 0.03 + r() * (x1 - x0 - 0.06),
          y: y0 + (y1 - y0) * (0.12 + r() * 0.72),
          sp: 0.000007 + r() * 0.000013,
          ph: r() * TAU,
          len: 0.006 + r() * 0.014,
          a: 0.45 + r() * 0.35,
          big: r() < 0.34 ? 1 : 0
        });
      }
      S.water.push({
        r: w.r, rows: w.rows || 4,
        amp: span(w.amp || 0.09, 0.06, 0.11, PUNCH.water[0], PUNCH.water[1]),
        excl: w.excl || [], glints: gl
      });
    });

    // 핫스팟
    (cfg.hots || []).forEach(function (h) {
      if (h.k === "fire") {
        const sp = [];
        const n = q(26);
        for (let i = 0; i < n; i++) {
          sp.push({ ph: r(), sp2: 0.000030 + r() * 0.000045, vx: (r() - 0.5) * 0.9, sz: 0.9 + r() * 1.2, ph2: r() * TAU });
        }
        S.fires.push({ x: h.x, y: h.y, r: h.r, ph: r() * TAU, sparks: sp });
      } else if (h.k === "smoke") {
        S.smokes.push({
          x: h.x, y: h.y, len: (h.len || 0.20) * 1.35, dx: (h.dx || 0) * 1.30, w: (h.w || 0.012) * 1.38,
          a: span(h.a || 0.14, 0.10, 0.20, PUNCH.smoke[0], PUNCH.smoke[1]),
          sp: (h.sp || 0.000032) * 1.15, n: q(Math.round((h.n || 5) * 1.7)), ph: r(), col: h.col || "238,234,226"
        });
      } else if (h.k === "spray") {
        const drops = [];
        for (let i = 0; i < q(h.n || 20); i++) {
          drops.push({ p0: r(), tx: h.base[0] + r() * (h.base[2] - h.base[0]), ty: h.base[1] + r() * (h.base[3] - h.base[1]), sz: 0.7 + r() * 0.8 });
        }
        S.sprays.push({ x: h.x, y: h.y, r: h.r || 0.01, arc: h.arc || 0.012, drops: drops, ph: r() * TAU });
      } else if (h.k === "glow") {
        S.glows.push({
          x: h.x, y: h.y, r: h.r * 1.12, col: h.col, per: h.per || 6000,
          a: span(h.a || 0.12, 0.08, 0.30, PUNCH.glow[0], PUNCH.glow[1]), ph: h.ph || 0
        });
      } else if (h.k === "spin") {
        S.spins.push({ x: h.x, y: h.y, r: h.r, n: h.n || 3, a0: h.a0 || 0, spd: (h.spd || 2.6) * 1.12, col: h.col, a: Math.min(0.55, (h.a || 0.1) * 2.1) });
      } else if (h.k === "glint") {
        S.glints.push({ x: h.x, y: h.y, rx: h.rx, ry: h.ry, ang: h.ang || -0.3, per: h.per || 12000, a: (h.a || 0.12) * 1.75, ph: h.ph || 0 });
      } else if (h.k === "boat") {
        S.boats.push({ x0: h.x0, x1: h.x1, y: h.y, h: h.h * 1.10, sp: (h.sp || 0.000007) * 1.45, kind: h.kind || "skiff", ph: r() * TAU, dir: r() > 0.5 ? 1 : -1 });
      } else if (h.k === "gull") {
        for (let i = 0; i < (h.n || 2); i++) {
          S.gulls.push({
            x: r(), y: (h.y || 0.14) + r() * 0.10,
            sp: 0.000006 + r() * 0.000006,
            sz: span(r(), 0, 1, PUNCH.gull[0], PUNCH.gull[1]),
            ph: r() * TAU, dir: r() > 0.4 ? 1 : -1
          });
        }
      } else if (h.k === "dust") {
        for (let i = 0; i < q(h.n || 6); i++) {
          S.dust.push({
            x: r() * 1.1, y: (h.y0 || 0.86) + r() * ((h.y1 || 0.98) - (h.y0 || 0.86)),
            w: 0.065 + r() * 0.115, sp: 0.0000035 + r() * 0.000004,
            a: 0.10 + r() * 0.10, ph: r() * TAU
          });
        }
      }
    });

    // 사람 — 그림 속 길 위에서만, 아주 작게
    (cfg.lanes || []).forEach(function (L) {
      for (let i = 0; i < (L.n || 2); i++) {
        S.walkers.push({
          L: L,
          u0: (i + r() * 0.6) / Math.max(1, L.n),
          sp: (L.sp || 0.000011) * 1.45 * (0.8 + r() * 0.5),
          dir: r() > 0.35 ? 1 : -1,
          sz: 0.8 + r() * 0.4,
          ph: r() * TAU,
          col: cfg.fig
        });
      }
    });

    // 하늘 구름 — 아주 옅게
    const nc = q(cfg.clouds || 0);
    for (let i = 0; i < nc; i++) {
      S.clouds.push({
        x: r(),
        y: 0.035 + r() * 0.20,
        w: 0.34 + r() * 0.34,
        sp: (0.0000018 + r() * 0.0000026) * 2.0,
        ph: r() * TAU,
        a: Math.min(0.19, (cfg.cloudA || 0.10) * PUNCH.cloud * (0.55 + r() * 0.65)),
        v: (r() * 3) | 0
      });
    }

    // 빛내림
    const nr = cfg.rays || 0;
    for (let i = 0; i < nr; i++) {
      S.rays.push({ off: (i - (nr - 1) / 2) * 0.115, w: 0.012 + r() * 0.020, ph: r() * TAU, a: span(r(), 0, 1, PUNCH.ray[0], PUNCH.ray[1]), sp: 0.000030 + r() * 0.000030 });
    }

    // 공중에 떠도는 미세 입자(꽃가루·먼지) — 그림 톤만큼만
    const nm = q(cfg.motes || 0);
    for (let i = 0; i < nm; i++) {
      S.motes.push({
        x: r(), y: 0.30 + r() * 0.62,
        sp: 0.0000035 + r() * 0.0000060,
        ph: r() * TAU, sz: 0.0012 + r() * 0.0014,
        dir: r() > 0.5 ? 1 : -1
      });
    }

    return S;
  }

  /* ---------- 장면 객체 ---------- */
  function clampStage(s) { return Math.max(1, Math.min(TOTAL, Math.round(s) || 1)); }

  function createScene(canvas, stage) {
    const scene = { canvas: canvas, stage: clampStage(stage), t0: performance.now(), prevFrame: null, tSwitch: 0, rect: null,
      progTarget: 1, progCur: undefined, imgV: lastV(clampStage(stage)), vid: null,
      painted: false, lastKind: null };
    scene.S = buildParts(scene.stage);
    scene.img = stageImg(scene.stage, scene.imgV);
    attachVideo(scene, scene.stage, scene.imgV);
    loadVariants(scene.stage);
    return scene;
  }

  /* 그림·영상이 바뀌는 순간의 화면을 한 장 찍어 두고, 새 장면 위에
     VAR_FADE 동안 겹쳐 지운다 — 그림↔영상 어느 쪽이든 똑같이 부드럽게 넘어간다. */
  function captureFrame(scene) {
    const cv = scene.canvas;
    if (!cv || !cv.width || !cv.height) return null;
    try {
      const c = document.createElement("canvas");
      c.width = cv.width; c.height = cv.height;
      c.getContext("2d").drawImage(cv, 0, 0);
      return c;
    } catch (e) { return null; }
  }

  /* 단계 진행률(0~1) — 그 액수만큼 건물이 지어진 모습으로 그린다 */
  function setProgress(scene, p) {
    if (!scene) return;
    const v = clamp(Number(p), 0, 1);
    scene.progTarget = isFinite(v) ? v : 1;
    // 진행률이 0.33 / 0.66을 넘는 순간 그림 변형도 같이 바꿔 둔다
    setVariant(scene, variantOf(scene.progTarget, scene.stage));
  }

  function setStage(scene, stage) {
    const next = clampStage(stage);
    if (next === scene.stage) return;
    // 지금 진행률에 맞는 변형으로 곧바로 갈아 끼운다(단계가 바뀌면 그림도 바뀐다)
    const v = variantOf(scene.progTarget, next);
    scene.prevFrame = captureFrame(scene);
    scene.tSwitch = 0;      // 새 그림·영상이 준비된 순간부터 크로스페이드 시작 (render)
    scene.stage = next;
    scene.S = buildParts(next);
    scene.imgV = v;
    scene.img = stageImg(next, v);
    attachVideo(scene, next, v);
    loadVariants(next);
  }

  /* 같은 단계 안에서 착공 → 증축 → 완공 그림으로 넘어간다 */
  function setVariant(scene, v) {
    if (v === scene.imgV) return;
    if (!scene.captured) {
      scene.prevFrame = captureFrame(scene);
      scene.tSwitch = 0;      // 새 그림·영상이 준비된 순간부터 크로스페이드 시작 (render)
    }
    scene.imgV = v;
    scene.img = stageImg(scene.stage, v);
    attachVideo(scene, scene.stage, v);
    loadVariants(scene.stage);
  }

  /* =======================================================================
     배경 — 프레임 안에 온전히, 아주 미세한 숨쉬기
     ======================================================================= */
  const FIT = 0.992;      // 99.2%로 넣고 숨쉬기 +0.5% → 최대 0.997 (픽셀 손실 없음)
  const FOCUS_Y = 0.018;

  function layout(iw, ih, w, h, t) {
    const fit = Math.min(w / iw, h / ih);                  // contain
    const breath = 1 + 0.005 * Math.sin(t / 13000);
    const s = fit * FIT * breath;
    const dw = iw * s, dh = ih * s;
    return {
      x: (w - dw) * 0.5 + Math.sin(t / 21000) * w * 0.0022,
      y: (h - dh) * (0.5 + FOCUS_Y) + Math.cos(t / 26000) * h * 0.0026,
      w: dw, h: dh
    };
  }

  // 바깥 여백을 채우는 "같은 그림을 크게 흐린" 배경
  const BACKS = {};
  function backdrop(img, w, h, dpr) {
    if (!img) return null;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    dpr = isFinite(dpr) && dpr > 0 ? dpr : 1;
    if (!iw || !ih || !isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return null;
    const key = img.src + "|" + Math.round(w) + "x" + Math.round(h) + "@" + dpr;
    if (BACKS[key] && BACKS[key].width > 1 && BACKS[key].height > 1) return BACKS[key];
    const cw = Math.max(2, Math.round(w * dpr * 0.5));
    const chh = Math.max(2, Math.round(h * dpr * 0.5));
    const cv = document.createElement("canvas");
    cv.width = cw; cv.height = chh;
    const c = cv.getContext("2d");
    if (!c || !cv.width || !cv.height) return null;
    const s = Math.max(cw / iw, chh / ih) * 1.25;
    const dw = iw * s, dh = ih * s;
    if ("filter" in c) c.filter = "blur(20px) saturate(1.02) brightness(.92)";
    c.drawImage(img, (cw - dw) / 2, (chh - dh) / 2, dw, dh);
    if ("filter" in c) c.filter = "none";
    c.fillStyle = "rgba(12,20,32,.46)";
    c.fillRect(0, 0, cw, chh);
    BACKS[key] = cv;
    const ks = Object.keys(BACKS);
    if (ks.length > 24) delete BACKS[ks[0]];
    return cv;
  }

  /* =======================================================================
     스프라이트 (매 프레임 새로 만들지 않도록 캐시)
     ======================================================================= */
  const BLOBS = {};
  function blob(rgb) {
    if (BLOBS[rgb]) return BLOBS[rgb];
    const s = 64, cv = document.createElement("canvas");
    cv.width = s; cv.height = s;
    const c = cv.getContext("2d");
    if (!c) return cv;
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(" + rgb + ",1)");
    g.addColorStop(0.42, "rgba(" + rgb + ",.42)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(s / 2, s / 2, s / 2, 0, TAU); c.fill();
    BLOBS[rgb] = cv;
    return cv;
  }

  let CLOUD_SPR = null;
  function cloudSprites() {
    if (CLOUD_SPR) return CLOUD_SPR;
    CLOUD_SPR = [];
    const mk = function (seed) {
      const w = 300, h = 150;
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const c = cv.getContext("2d");
      if (!c) return cv;
      const r = mulberry(seed);
      if ("filter" in c) c.filter = "blur(14px)";
      for (let i = 0; i < 13; i++) {
        const px = w * (0.20 + r() * 0.60);
        const py = h * (0.46 + (r() - 0.5) * 0.34);
        const pr = h * (0.22 + r() * 0.26);
        const g = c.createRadialGradient(px, py - pr * 0.25, 0, px, py, pr);
        g.addColorStop(0, "rgba(255,252,244,.62)");
        g.addColorStop(0.55, "rgba(252,248,238,.30)");
        g.addColorStop(1, "rgba(250,246,236,0)");
        c.fillStyle = g;
        c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
      }
      if ("filter" in c) c.filter = "none";
      return cv;
    };
    for (let i = 0; i < 3; i++) CLOUD_SPR.push(mk(1721 + i * 53));
    return CLOUD_SPR;
  }

  /* ---------- 새 (하늘을 가로지르는 실루엣) ---------- */
  function drawGull(ctx, x, y, s, t, ph, col) {
    const flap = Math.sin(t / 150 + ph);
    const up = s * (0.30 + flap * 0.70);
    ctx.save();
    ctx.strokeStyle = col || "rgba(52,58,66,.62)";
    ctx.lineWidth = Math.max(1.0, s * 0.30);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - s, y - up * 0.5);
    ctx.quadraticCurveTo(x - s * 0.35, y + s * 0.16, x, y);
    ctx.quadraticCurveTo(x + s * 0.35, y + s * 0.16, x + s, y - up * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  /* =======================================================================
     그리기 — 프레임 좌표 도우미
     ======================================================================= */
  function makeMap(box) {
    return {
      x: function (n) { return box.x + n * box.w; },
      y: function (n) { return box.y + n * box.h; },
      w: function (n) { return n * box.w; }
    };
  }

  /* ---------- 1) 하늘: 구름 드리프트 + 빛내림 ---------- */
  /* 하늘 층은 오프스크린에 그린 뒤 아래 경계를 부드럽게 마스킹해 얹는다.
     (예전에는 sky 경계에서 딱 잘려 하늘이 가로줄로 끊겨 보였다) */
  const SKY_LAYERS = {};
  function skyLayer(w, h, dpr) {
    const key = Math.round(w) + "x" + Math.round(h) + "@" + dpr;
    let o = SKY_LAYERS[key];
    if (!o) {
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
      o = SKY_LAYERS[key] = { cv: cv, ctx: cv.getContext("2d") };
      const ks = Object.keys(SKY_LAYERS);
      if (ks.length > 8) delete SKY_LAYERS[ks[0]];
    }
    return o;
  }

  function drawSky(ctx, S, t, box, w, h, dpr) {
    const cfg = S.cfg;
    const M = makeMap(box);
    const skyBottom = M.y(Math.min(0.985, cfg.sky || 0.34));
    const layer = skyLayer(w, h, dpr);
    if (!layer || !layer.ctx) return;
    const L = layer.ctx;

    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = "source-over";
    L.globalAlpha = 1;
    L.clearRect(0, 0, layer.cv.width, layer.cv.height);
    L.setTransform(dpr, 0, 0, dpr, 0, 0);
    L.save();
    L.beginPath();
    L.rect(box.x, box.y, box.w, box.h);       // 그림 프레임 밖으로는 새지 않게
    L.clip();

    // 빛내림 — 구름 뒤에서 내려온다 (구름보다 먼저 그려 구름이 햇살을 가린다)
    if (cfg.sun && S.rays.length) {
      const sx = M.x(cfg.sun[0]), sy = M.y(cfg.sun[1]);
      const cx = M.x(0.5), cy = M.y(0.5);
      const base = Math.atan2(cy - sy, cx - sx);
      const reach = Math.sqrt(box.w * box.w + box.h * box.h) * 1.15;
      L.globalCompositeOperation = "lighter";
      // 폭 가장자리를 부드럽게 — 바깥겹부터 3겹으로 겹쳐 그린다 (합이 1이 되게)
      const LAY = [[3.8, 0.14], [2.2, 0.30], [1.0, 0.56]];
      for (let i = 0; i < S.rays.length; i++) {
        const ray = S.rays[i];
        const ang = base + ray.off + Math.sin(t * ray.sp + ray.ph) * 0.012;
        const ex = sx + Math.cos(ang) * reach;
        const ey = sy + Math.sin(ang) * reach;
        const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
        const a = ray.a * (0.50 + 0.50 * Math.sin(t / 4200 + ray.ph));
        const g = L.createLinearGradient(sx, sy, ex, ey);
        g.addColorStop(0, "rgba(255,244,210," + a.toFixed(3) + ")");
        g.addColorStop(0.55, "rgba(255,240,200," + (a * 0.42).toFixed(3) + ")");
        g.addColorStop(1, "rgba(255,236,190,0)");
        L.fillStyle = g;
        for (let K = 0; K < LAY.length; K++) {
          const half = ray.w * LAY[K][0];
          L.globalAlpha = LAY[K][1];
          L.beginPath();
          L.moveTo(sx + nx * half * box.w, sy + ny * half * box.h);
          L.lineTo(ex + nx * half * box.w * 1.8, ey + ny * half * box.h * 1.8);
          L.lineTo(ex - nx * half * box.w * 1.8, ey - ny * half * box.h * 1.8);
          L.lineTo(sx - nx * half * box.w, sy - ny * half * box.h);
          L.closePath();
          L.fill();
        }
      }
      L.globalAlpha = 1;
      // 해 주변 번짐
      const bloom = 0.085 + 0.040 * Math.sin(t / 7000);
      const bgc = L.createRadialGradient(sx, sy, 0, sx, sy, Math.max(box.w, box.h) * 0.42);
      bgc.addColorStop(0, "rgba(255,240,205," + bloom.toFixed(3) + ")");
      bgc.addColorStop(1, "rgba(255,236,190,0)");
      L.fillStyle = bgc;
      L.fillRect(box.x, box.y, box.w, skyBottom - box.y);
      L.globalCompositeOperation = "source-over";
    }

    // 구름 — 그림 구름톤에 맞춘 옅은 층 (햇살 앞에 떠서 빛을 가린다)
    if (S.clouds.length) {
      const spr = cloudSprites();
      for (let i = 0; i < S.clouds.length; i++) {
        const c = S.clouds[i];
        const img = spr[c.v];
        if (!img || !img.width) continue;
        const span = 1.35;
        let u = (c.x + t * c.sp) % span;
        if (u < 0) u += span;
        const cx = M.x(u * span - 0.18);
        const cy = M.y(c.y + Math.sin(t / 9000 + c.ph) * 0.012);
        const dw = M.w(c.w);
        const dh = dw * 0.5;
        L.globalAlpha = c.a * (0.55 + 0.45 * Math.sin(t / 11000 + c.ph));
        L.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
      }
      L.globalAlpha = 1;
    }

    L.restore();

    // 하늘 아래 경계 — 딱 자르지 않고 마지막 한 줌을 부드럽게 지운다
    const feather = Math.max(4, box.h * 0.055);
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = "destination-in";
    const mask = L.createLinearGradient(0, (skyBottom - feather) * dpr, 0, skyBottom * dpr);
    mask.addColorStop(0, "rgba(0,0,0,1)");
    mask.addColorStop(1, "rgba(0,0,0,0)");
    L.fillStyle = mask;
    L.fillRect(0, 0, layer.cv.width, layer.cv.height);
    L.globalCompositeOperation = "source-over";

    // 본 화면에 얹기
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.drawImage(layer.cv, 0, 0, w, h);
    ctx.restore();
  }

  /* ---------- 물결 구간 계산 (가려진 곳 제외) ---------- */
  function waterSpans(w, yN, x0, x1) {
    let spans = [[x0, x1]];
    const ex = w.excl;
    for (let i = 0; i < ex.length; i++) {
      const e = ex[i];
      if (yN < e[1] || yN > e[3]) continue;
      const nx = [];
      for (let s = 0; s < spans.length; s++) {
        const sp = spans[s];
        if (e[2] <= sp[0] || e[0] >= sp[1]) { nx.push(sp); continue; }
        if (sp[0] < e[0]) nx.push([sp[0], e[0]]);
        if (e[2] < sp[1]) nx.push([e[2], sp[1]]);
      }
      spans = nx;
    }
    const out = [];
    for (let i = 0; i < spans.length; i++) if (spans[i][1] - spans[i][0] > 0.006) out.push(spans[i]);
    return out;
  }

  function inExcl(w, x, y) {
    for (let i = 0; i < w.excl.length; i++) {
      const e = w.excl[i];
      if (x > e[0] && x < e[2] && y > e[1] && y < e[3]) return true;
    }
    return false;
  }

  /* ---------- 2) 수면: 실제 물 영역에만 물결·반짝임 ---------- */
  function drawWater(ctx, S, t, box) {
    const M = makeMap(box);
    for (let wi = 0; wi < S.water.length; wi++) {
      const w = S.water[wi];
      const x0 = w.r[0], y0 = w.r[1], x1 = w.r[2], y1 = w.r[3];
      if (x1 <= x0 || y1 <= y0) continue;
      const py0 = M.y(y0), py1 = M.y(y1);
      const ph = (y1 - y0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(M.x(x0), py0, M.w(x1 - x0), py1 - py0);
      ctx.clip();

      // 물빛 베일
      const vg = ctx.createLinearGradient(0, py0, 0, py1);
      const va = 0.09 + 0.03 * Math.sin(t / 5200 + wi);
      vg.addColorStop(0, "rgba(214,240,246," + (va * 0.7).toFixed(3) + ")");
      vg.addColorStop(0.55, "rgba(198,232,242," + va.toFixed(3) + ")");
      vg.addColorStop(1, "rgba(186,222,236,0.015)");
      ctx.fillStyle = vg;
      ctx.fillRect(M.x(x0), py0, M.w(x1 - x0), py1 - py0);

      // 수평 물결 — 그림 좌표를 따라 실제로 출렁이도록 사인 곡선으로
      const rows = w.rows;
      const wob = box.h * 0.0060;        // 물결의 위아래 출렁임 폭 (이전 0.0018)
      ctx.lineCap = "round";
      for (let i = 0; i < rows; i++) {
        const u = (i + 0.6) / rows;
        const yN = y0 + ph * u + Math.sin(t / 4200 + i * 1.9 + wi) * (ph / rows) * 0.55;
        const spans = waterSpans(w, yN, x0 + 0.008, x1 - 0.008);
        for (let s = 0; s < spans.length; s++) {
          const sx = M.x(spans[s][0]), ex = M.x(spans[s][1]);
          if (ex - sx < 3) continue;
          const a = w.amp * (0.30 + 0.70 * Math.abs(Math.sin(t / 2600 + i * 2.3 + wi * 1.7)));
          const g = ctx.createLinearGradient(sx, 0, ex, 0);
          g.addColorStop(0, "rgba(255,255,255,0)");
          g.addColorStop(0.22, "rgba(255,255,255," + (a * 0.55).toFixed(3) + ")");
          g.addColorStop(0.50, "rgba(255,255,255," + a.toFixed(3) + ")");
          g.addColorStop(0.78, "rgba(255,255,255," + (a * 0.50).toFixed(3) + ")");
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = Math.max(0.9, box.w * 0.0022);
          const seg = clamp(Math.round((ex - sx) / (box.w * 0.045)), 6, 44);
          ctx.beginPath();
          for (let k = 0; k <= seg; k++) {
            const px = sx + ((ex - sx) * k) / seg;
            const pxn = spans[s][0] + ((spans[s][1] - spans[s][0]) * k) / seg;
            const py = M.y(yN) + Math.sin(pxn * 26 + t / 850 + i * 1.7 + wi) * wob * (0.62 + 0.38 * Math.sin(t / 3100 + i));
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }

      // 반짝임 — 수면 위 물비늘 (긴 빛 + 큰 반짝임엔 십자 불꽃)
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < w.glints.length; i++) {
        const g = w.glints[i];
        let nx = (g.x + t * g.sp) % 1;
        if (nx < 0) nx += 1;
        if (nx < x0 + 0.01 || nx > x1 - 0.01) continue;
        if (inExcl(w, nx, g.y)) continue;
        const tw = Math.pow(Math.abs(Math.sin(t / 1300 + g.ph)), 2.2);
        const a = g.a * (0.20 + 0.80 * tw);
        if (a < 0.03) continue;
        const cx = M.x(nx), cy = M.y(g.y + Math.sin(t / 1700 + g.ph) * 0.0018);
        const lw = M.w(g.len);
        const th = Math.max(1.1, box.w * 0.0019);
        if (g.big) {
          const gg = ctx.createRadialGradient(cx, cy, 0, cx, cy, lw * 0.85);
          gg.addColorStop(0, "rgba(255,255,255," + Math.min(1, a * 0.34).toFixed(3) + ")");
          gg.addColorStop(0.5, "rgba(255,250,232," + (a * 0.14).toFixed(3) + ")");
          gg.addColorStop(1, "rgba(255,250,232,0)");
          ctx.fillStyle = gg;
          ctx.beginPath(); ctx.arc(cx, cy, lw * 0.85, 0, TAU); ctx.fill();
          ctx.globalAlpha = Math.min(1, a * 0.62);
          ctx.fillStyle = "rgba(255,255,255,1)";
          ctx.fillRect(cx - lw * 0.9, cy - th * 0.5, lw * 1.8, th);
        } else {
          ctx.globalAlpha = a;
          ctx.fillStyle = "rgba(255,255,255,1)";
          ctx.fillRect(cx - lw / 2, cy, lw, th);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    }
  }

  /* ---------- 3) 불빛 호흡 (창문·네온·가로등·장미창·게이트) ---------- */
  function drawGlows(ctx, S, t, box) {
    const M = makeMap(box);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < S.glows.length; i++) {
      const g = S.glows[i];
      const a = g.a * (0.30 + 0.70 * (0.5 + 0.5 * Math.sin((t / g.per) * TAU + g.ph)));
      if (a < 0.004) continue;
      const R = M.w(g.r);
      const cx = M.x(g.x), cy = M.y(g.y);
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      rg.addColorStop(0, "rgba(" + g.col + "," + a.toFixed(3) + ")");
      rg.addColorStop(0.36, "rgba(" + g.col + "," + (a * 0.40).toFixed(3) + ")");
      rg.addColorStop(1, "rgba(" + g.col + ",0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- 4) 유리·금속 반사 훑기 (돔) ---------- */
  function drawGlints(ctx, S, t, box) {
    const M = makeMap(box);
    for (let i = 0; i < S.glints.length; i++) {
      const g = S.glints[i];
      const p = ((t / g.per + g.ph) % 1);
      const cx = M.x(g.x), cy = M.y(g.y);
      const rx = M.w(g.rx), ry = M.w(g.ry);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
      ctx.clip();
      ctx.globalCompositeOperation = "lighter";
      const bx = cx + (p - 0.5) * rx * 2.6;
      const band = Math.max(6, rx * 0.34);
      const gd = ctx.createLinearGradient(bx - band, cy - ry, bx + band, cy + ry);
      const a = g.a * Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
      gd.addColorStop(0, "rgba(255,255,255,0)");
      gd.addColorStop(0.5, "rgba(255,250,235," + a.toFixed(3) + ")");
      gd.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gd;
      ctx.save();
      ctx.translate(bx, cy);
      ctx.rotate(g.ang);
      ctx.fillRect(-band, -ry * 1.6, band * 2, ry * 3.2);
      ctx.restore();
      ctx.restore();
    }
  }

  /* ---------- 5) 바람개비·풍력 터빈 날개 회전 (그림 날개 위에 겹치는 잔상) ---------- */
  function drawSpins(ctx, S, t, box) {
    const M = makeMap(box);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < S.spins.length; i++) {
      const sp = S.spins[i];
      const cx = M.x(sp.x), cy = M.y(sp.y), R = M.w(sp.r);
      if (R < 2) continue;
      for (let b = 0; b < sp.n; b++) {
        const ang = sp.a0 + (b * TAU) / sp.n + (t / 1000) * sp.spd;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        const g = ctx.createLinearGradient(R * 0.12, 0, R, 0);
        g.addColorStop(0, "rgba(" + sp.col + ",0)");
        g.addColorStop(0.55, "rgba(" + sp.col + "," + (sp.a * 0.55).toFixed(3) + ")");
        g.addColorStop(0.90, "rgba(" + sp.col + "," + (sp.a * 0.85).toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + sp.col + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(R * 0.14, -R * 0.014);
        ctx.quadraticCurveTo(R * 0.62, -R * 0.050, R * 0.99, -R * 0.026);
        ctx.lineTo(R * 0.99, R * 0.026);
        ctx.quadraticCurveTo(R * 0.62, R * 0.050, R * 0.14, R * 0.014);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // 축 주변 잔광
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.22);
      rg.addColorStop(0, "rgba(" + sp.col + "," + (sp.a * 0.6).toFixed(3) + ")");
      rg.addColorStop(1, "rgba(" + sp.col + ",0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.22, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- 6) 연기 (굴뚝·모닥불·기관차) ---------- */
  function drawSmoke(ctx, S, t, box) {
    const M = makeMap(box);
    for (let i = 0; i < S.smokes.length; i++) {
      const s = S.smokes[i];
      const spr = blob(s.col);
      for (let k = 0; k < s.n; k++) {
        const u = ((t * s.sp + k / s.n + s.ph) % 1);
        const x = M.x(s.x + u * s.dx + Math.sin(u * 3.2 + s.ph * 6.28 + k) * s.w * 0.55);
        const y = M.y(s.y - u * s.len);
        const rr = M.w(s.w * (0.50 + u * 2.6));
        const a = s.a * Math.sin(Math.PI * Math.min(1, u * 1.12)) * (1 - u * 0.22);
        if (a <= 0.002) continue;
        ctx.globalAlpha = Math.min(1, a);
        ctx.drawImage(spr, x - rr, y - rr, rr * 2, rr * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 7) 모닥불 (불티 + 아지랑이) ---------- */
  function drawFires(ctx, S, t, box) {
    const M = makeMap(box);
    for (let i = 0; i < S.fires.length; i++) {
      const f = S.fires[i];
      const cx = M.x(f.x), cy = M.y(f.y), R = M.w(f.r);
      const fl = 0.74 + 0.26 * Math.sin(t / 120 + f.ph) + 0.08 * Math.sin(t / 41 + f.ph * 2);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(cx, cy, R * 0.10, cx, cy, R * 2.5);
      g.addColorStop(0, "rgba(255,226,166," + (0.62 * fl).toFixed(3) + ")");
      g.addColorStop(0.38, "rgba(255,164,76," + (0.31 * fl).toFixed(3) + ")");
      g.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R * 2.5, 0, TAU); ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < f.sparks.length; k++) {
        const e = f.sparks[k];
        const u = ((t * e.sp2 + e.ph) % 1);
        const x = cx + (Math.sin(u * 6.0 + e.ph2) * 0.6 + e.vx * u) * R;
        const y = cy - u * R * 4.4;
        const a = (1 - u) * (0.72 + 0.28 * Math.sin(t / 90 + e.ph2));
        if (a < 0.03) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = "rgba(255,214,150,1)";
        const sz = Math.max(0.9, R * 0.075 * e.sz);
        ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill();
      }
      // 아지랑이 — 불 위로 몽글몽글 피어오르는 열기
      const hs = blob("255,198,132");
      for (let k = 0; k < 3; k++) {
        const u = ((t * 0.000017 + k / 3 + f.ph) % 1);
        const rr = M.w(f.r * (0.9 + u * 2.3));
        const a = 0.30 * Math.sin(Math.PI * Math.min(1, u * 1.25));
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        ctx.drawImage(hs, cx - rr + Math.sin(u * 6 + k + f.ph) * rr * 0.4,
          cy - u * R * 5.2 - rr, rr * 2, rr * 2);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  /* ---------- 8) 분수 물보라 ---------- */
  function drawSprays(ctx, S, t, box) {
    const M = makeMap(box);
    for (let i = 0; i < S.sprays.length; i++) {
      const sp = S.sprays[i];
      const jx = M.x(sp.x), jy = M.y(sp.y);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // 물기둥
      const col = ctx.createLinearGradient(0, jy, 0, jy + M.w(sp.r) * 5);
      col.addColorStop(0, "rgba(236,250,255,0.46)");
      col.addColorStop(1, "rgba(236,250,255,0)");
      ctx.fillStyle = col;
      ctx.fillRect(jx - M.w(sp.r) * 0.5, jy, M.w(sp.r), M.w(sp.r) * 5);

      // 떨어지는 물방울
      ctx.fillStyle = "rgba(246,253,255,1)";
      for (let k = 0; k < sp.drops.length; k++) {
        const d = sp.drops[k];
        const p = ((t * 0.00042 + d.p0) % 1);
        const x = jx + (M.x(d.tx) - jx) * p + Math.sin(t / 400 + d.p0 * 9) * M.w(0.002);
        const y = jy + (M.y(d.ty) - jy) * p - M.w(sp.arc) * Math.sin(Math.PI * p);
        const a = 0.75 * Math.sin(Math.PI * Math.min(1, p * 1.05));
        if (a < 0.05) continue;
        ctx.globalAlpha = a;
        const sz = Math.max(0.6, M.w(0.0014) * d.sz);
        ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill();
      }
      // 물안개
      const spr = blob("226,246,252");
      for (let k = 0; k < 3; k++) {
        const u = ((t * 0.00022 + k / 3 + sp.ph) % 1);
        const rr = M.w(sp.r * (1.4 + u * 2.6));
        ctx.globalAlpha = 0.13 * (1 - u);
        ctx.drawImage(spr, jx - rr, jy + M.w(sp.r) * 0.6 - rr, rr * 2, rr * 2);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  /* ---------- 9) 물 위의 작은 배 실루엣 ---------- */
  function drawBoats(ctx, S, t, box, night) {
    const M = makeMap(box);
    for (let i = 0; i < S.boats.length; i++) {
      const b = S.boats[i];
      const u = ((t * b.sp + b.ph) % 1);
      const uu = b.dir > 0 ? u : 1 - u;
      const nx = b.x0 + uu * (b.x1 - b.x0);
      const bob = Math.sin(t / 1400 + b.ph) * box.h * 0.0022;
      const x = M.x(nx), y = M.y(b.y) + bob;
      const w = M.w(b.h * 2.6), hgt = M.w(b.h);
      const fade = Math.min(1, Math.min(u, 1 - u) / 0.12);
      ctx.save();
      ctx.globalAlpha = 0.78 * fade;

      // 잔물결
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = Math.max(0.7, box.w * 0.0015);
      ctx.beginPath();
      ctx.moveTo(x - w * (b.dir > 0 ? 1.5 : -0.5), y + hgt * 0.10);
      ctx.lineTo(x + w * (b.dir > 0 ? -0.5 : 1.5), y + hgt * 0.10);
      ctx.stroke();

      // 선체
      ctx.fillStyle = night > 0.5 ? "rgba(24,30,42,.85)" : "rgba(58,54,46,.78)";
      ctx.beginPath();
      ctx.moveTo(x - w * 0.50, y - hgt * 0.16);
      ctx.lineTo(x + w * 0.50, y - hgt * 0.16);
      ctx.quadraticCurveTo(x + w * 0.34, y + hgt * 0.30, x, y + hgt * 0.30);
      ctx.quadraticCurveTo(x - w * 0.34, y + hgt * 0.30, x - w * 0.50, y - hgt * 0.16);
      ctx.closePath();
      ctx.fill();

      if (b.kind === "canoe" || b.kind === "row") {
        // 노 젓는 실루엣
        ctx.strokeStyle = "rgba(48,44,38,.7)";
        ctx.lineWidth = Math.max(0.7, box.w * 0.0018);
        const sw = Math.sin(t / 700 + b.ph) * 0.6;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.10, y + hgt * 0.05);
        ctx.lineTo(x - w * 0.10, y - hgt * 0.75);
        ctx.moveTo(x - w * 0.10, y - hgt * 0.55);
        ctx.lineTo(x - w * 0.10 + w * 0.55, y + hgt * (0.05 + sw * 0.1));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* ---------- 10) 아주 작은 사람 — 그림 속 길 위에서만 ---------- */
  function drawWalker(ctx, x, y, hgt, t, w) {
    const H = hgt, wd = H * 0.30;
    const ph = t / 170 + w.ph;
    const swing = Math.sin(ph) * 0.55;
    const bob = Math.abs(Math.sin(ph)) * H * 0.03;

    // 그림자
    ctx.fillStyle = "rgba(26,22,16,.20)";
    ctx.beginPath();
    ctx.ellipse(x, y, wd * 0.85, H * 0.09, 0, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = w.col;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1, H * 0.11);
    const hipY = y - H * 0.42 + bob;
    ctx.beginPath();
    ctx.moveTo(x, hipY);
    ctx.lineTo(x + Math.sin(swing) * H * 0.20, y - Math.abs(Math.cos(swing)) * H * 0.02);
    ctx.moveTo(x, hipY);
    ctx.lineTo(x - Math.sin(swing) * H * 0.20, y - Math.abs(Math.cos(swing)) * H * 0.02);
    ctx.stroke();

    ctx.fillStyle = w.col;
    const shoulderY = y - H * 0.76 + bob;
    ctx.beginPath();
    ctx.moveTo(x - wd * 0.52, hipY + H * 0.03);
    ctx.lineTo(x - wd * 0.58, shoulderY);
    ctx.quadraticCurveTo(x, shoulderY - H * 0.07, x + wd * 0.58, shoulderY);
    ctx.lineTo(x + wd * 0.52, hipY + H * 0.03);
    ctx.closePath();
    ctx.fill();

    // 머리
    ctx.beginPath();
    ctx.arc(x, y - H * 0.88 + bob, H * 0.115, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawWalkers(ctx, S, t, box) {
    const M = makeMap(box);
    for (let i = 0; i < S.walkers.length; i++) {
      const w = S.walkers[i];
      const L = w.L;
      const u = a01((t * w.sp + w.u0) % 1.06);
      const uu = w.dir > 0 ? u : 1 - u;
      const nx = L.a[0] + (L.b[0] - L.a[0]) * uu;
      const ny = L.a[1] + (L.b[1] - L.a[1]) * uu;
      const fade = Math.min(1, Math.min(uu, 1 - uu) / 0.09);
      if (fade <= 0.02) continue;
      const hgt = M.w((L.h[0] + (L.h[1] - L.h[0]) * ((i % 3) / 2)) * w.sz);
      ctx.save();
      ctx.globalAlpha = 0.72 * fade;
      drawWalker(ctx, M.x(nx), M.y(ny), hgt, t, w);
      ctx.restore();
    }
  }
  function a01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ---------- 11) 공중 입자 ---------- */
  function drawMotes(ctx, S, t, box) {
    const M = makeMap(box);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < S.motes.length; i++) {
      const m = S.motes[i];
      const cyc = ((t * m.sp + m.ph) % 1);
      const x = M.x(m.x + Math.sin(t / 3400 + m.ph) * 0.035 + cyc * 0.05 * m.dir);
      const y = M.y(m.y - cyc * 0.16);
      const a = (1 - cyc) * 0.42;
      if (a < 0.02) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(255,250,232,1)";
      const sz = Math.max(0.5, M.w(m.sz));
      ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ---------- 12) 화성 먼지 ---------- */
  function drawDust(ctx, S, t, box) {
    const M = makeMap(box);
    const spr = blob("214,150,110");
    for (let i = 0; i < S.dust.length; i++) {
      const d = S.dust[i];
      let nx = (d.x + t * d.sp) % 1.25;
      if (nx < 0) nx += 1.25;
      nx -= 0.12;
      const rr = M.w(d.w * (0.8 + 0.4 * Math.sin(t / 3000 + d.ph)));
      ctx.globalAlpha = d.a * (0.5 + 0.5 * Math.sin(t / 2600 + d.ph));
      ctx.drawImage(spr, M.x(nx) - rr, M.y(d.y) - rr * 0.42, rr * 2, rr * 0.84);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 13) 갈매기 ---------- */
  function drawGulls(ctx, S, t, box) {
    const M = makeMap(box);
    // 밝은 하늘에는 어두운 실루엣, 노을·밤에는 밝은 실루엣
    const night = (S.cfg.sky || 0.34) >= 0.5 || !!(S.cfg.sun && S.cfg.sun[1] > 0.5);
    const col = night ? "rgba(255,246,232,.88)" : "rgba(48,54,62,.62)";
    for (let i = 0; i < S.gulls.length; i++) {
      const g = S.gulls[i];
      let u = ((g.x + t * g.sp * g.dir) % 1.2 + 1.2) % 1.2 - 0.1;
      drawGull(ctx, M.x(u), M.y(g.y + Math.sin(t / 2600 + g.ph) * 0.016), M.w(g.sz), t, g.ph, col);
    }
  }

  /* =======================================================================
     14) 완공 아우라 — 마지막 구간에서 따뜻한 빛만 옅게 더한다
     · 예전의 안개 베일·비계 격자·수직 클리핑 덮개는 2026-11-28 걷어냈다.
       이제 "지어지는 모습"은 그림 자체(stage-XX-1 → -2 → -3)가 맡는다.
     ======================================================================= */
  const AURA_FROM = 0.66;        // 여기부터 완공 황금빛이 차오른다
  const AURA_FULL = 0.92;        // 이 진행률에서 아우라가 꽉 찬다

  function smoothstep(x) { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); }

  function drawBuild(ctx, scene, t, box) {
    const p = scene.progCur === undefined ? 1 : scene.progCur;

    // 완공 아우라 — 완공 그림(-3)으로 넘어가는 66%부터 서서히
    const aura = smoothstep((p - AURA_FROM) / (AURA_FULL - AURA_FROM));
    if (aura > 0.01) {
      const cx = box.x + box.w * 0.5, cy = box.y + box.h * 0.74;
      const R = Math.max(box.w, box.h) * 0.72;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const ag = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      ag.addColorStop(0, "rgba(255,214,150," + (0.17 * aura).toFixed(3) + ")");
      ag.addColorStop(0.55, "rgba(255,206,140," + (0.06 * aura).toFixed(3) + ")");
      ag.addColorStop(1, "rgba(255,206,140,0)");
      ctx.fillStyle = ag;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.restore();
    }
  }

  /* =======================================================================
     프레임 렌더
     ======================================================================= */
  /* src = { draw, iw, ih, poster } — 그림이든 영상 프레임이든 같은 경로로 그린다 */
  function drawScene(ctx, scene, src, w, h, t, alpha, dpr) {
    if (!src || !src.draw || !src.iw || !src.ih) return null;
    const bg = backdrop(src.poster, w, h, dpr);
    const box = layout(src.iw, src.ih, w, h, t);
    ctx.save();
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha = alpha;
    if (bg && bg.width > 1 && bg.height > 1) {
      ctx.drawImage(bg, 0, 0, w, h);
    } else {
      ctx.fillStyle = "#16202c";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src.draw, box.x, box.y, box.w, box.h);
    ctx.restore();
    return box;
  }

  /* 지금 그릴 수 있는 것 — 영상이 준비됐으면 영상, 아직이면 같은 그림 */
  function sourceOf(scene) {
    const img = scene.img;
    const aReady = !!(img && img.complete && img.naturalWidth > 0);
    const el = scene.vid;
    if (videoReady(el)) {
      return { draw: el, iw: el.videoWidth, ih: el.videoHeight, poster: aReady ? img : null, video: true };
    }
    if (aReady) return { draw: img, iw: img.naturalWidth, ih: img.naturalHeight, poster: img };
    return null;
  }

  /* 예전의 밝은 placeholder() 는 2026-12-26 제거했다 — 새 그림·영상이 준비되기 전에
     이 함수가 하늘빛 빈 화면을 그려 전환마다 하얀 번쩍임을 만들었다.
     지금은 render() 가 직전에 그려 둔 유효한 프레임을 그대로 유지한다. */

  function drawOverlay(ctx, scene, t, w, h, box, dpr) {
    const S = scene.S;
    if (!S || !box) return;
    const night = S.cfg.sky >= 0.5 ? 0.6 : 0;

    drawSky(ctx, S, t, box, w, h, dpr || 1);
    drawWater(ctx, S, t, box);
    drawGlints(ctx, S, t, box);
    drawGlows(ctx, S, t, box);
    drawSpins(ctx, S, t, box);
    drawSmoke(ctx, S, t, box);
    drawSprays(ctx, S, t, box);
    drawFires(ctx, S, t, box);
    drawGulls(ctx, S, t, box);
    drawBoats(ctx, S, t, box, night);
    drawDust(ctx, S, t, box);
    drawWalkers(ctx, S, t, box);
    drawMotes(ctx, S, t, box);
  }

  function render(scene, now) {
    const cv = scene.canvas;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = cv.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const wantW = Math.max(1, Math.round(rect.width * dpr));
    const wantH = Math.max(1, Math.round(rect.height * dpr));
    if (cv.width !== wantW || cv.height !== wantH) { cv.width = wantW; cv.height = wantH; scene.painted = false; }

    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width, h = rect.height;
    const t = now - scene.t0;

    // 단계 진행률 — 바꾸면 건물이 지어지듯 천천히 따라온다 (프레임 간격 보정 lerp)
    if (scene.progCur === undefined) scene.progCur = scene.progTarget;
    else {
      const dt = scene.lastT === undefined ? 16 : Math.min(120, Math.max(1, now - scene.lastT));
      const k = 1 - Math.exp(-dt / 170);
      scene.progCur += (scene.progTarget - scene.progCur) * k;
      if (Math.abs(scene.progTarget - scene.progCur) < 0.0008) scene.progCur = scene.progTarget;
    }
    scene.lastT = now;

    // 다음 변형이 지금과 다르면 — 화면을 지우기 전에 지금 프레임을 먼저 찍어 둔다
    const nextV = variantOf(scene.progTarget, scene.stage);
    if (nextV !== scene.imgV) {
      scene.prevFrame = captureFrame(scene);
      scene.tSwitch = 0;      // 새 그림·영상이 준비된 순간부터 크로스페이드 시작
      scene.captured = true;
    }

    // 건물 그림 변형 — 진행률이 0.33 / 0.66을 넘으면 그림 자체가 바뀐다
    setVariant(scene, nextV);
    scene.captured = false;

    // 이 장면이 지금 쓰는 영상 — 매 프레임 '사용 중'으로 표시하고,
    // 들어냈으면 다시 살린다(캐시에서 곧장 복구). 일시정지됐으면 다시 재생.
    ensureVideo(scene);
    if (scene.vid && scene.vid.paused && vidActive(scene.vidKey)) play(scene.vid);

    const src = sourceOf(scene);

    // 새 그림·영상이 아직 준비되지 않았다 — 예전에는 여기서 밝은 placeholder() 를
    // 그려 하얀 화면이 번쩍였다. 이제는 캔버스를 지우지 않고 직전에 그려 둔
    // 유효한 프레임을 그대로 유지한다(아직 한 장도 못 그렸으면 어두운 바탕만).
    if (!src) {
      heldFrames++;
      if (!scene.painted) {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#16202c";
        ctx.fillRect(0, 0, w, h);
      }
      sweepVideos(performance.now());
      return;
    }

    // 그림 ↔ 영상이 서로 넘어가는 순간도 직전 프레임을 찍어 부드럽게 겹쳐 바꾼다
    const srcKind = src.video ? "v" : "i";
    if (scene.painted && scene.lastKind && scene.lastKind !== srcKind && !scene.prevFrame) {
      const cap = captureFrame(scene);
      if (cap) { scene.prevFrame = cap; scene.tSwitch = now; }
    }
    scene.lastKind = srcKind;
    // 준비되기 전까지 기다리던 크로스페이드는 지금부터 시작한다
    if (scene.prevFrame && !scene.tSwitch) scene.tSwitch = now;

    ctx.clearRect(0, 0, w, h);
    const box = drawScene(ctx, scene, src, w, h, t, 1, dpr);
    scene.rect = box;
    scene.painted = true;

    if (box) {
      drawOverlay(ctx, scene, t, w, h, box, dpr);
      drawBuild(ctx, scene, t, box);
    }

    // 시네마틱 색감 — 아주 옅은 온기 펄스 + 비네트
    ctx.save();
    const cfg = scene.S.cfg;
    if (cfg.sun && box) {
      const sx = box.x + cfg.sun[0] * box.w;
      const sy = box.y + cfg.sun[1] * box.h;
      const pa = 0.022 + 0.012 * Math.sin(t / 11000);
      const pg = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(w, h) * 0.95);
      pg.addColorStop(0, "rgba(255,214,158," + pa.toFixed(3) + ")");
      pg.addColorStop(0.6, "rgba(255,206,150,0)");
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, w, h);
    }
    const grade = ctx.createLinearGradient(0, 0, w, h * 1.1);
    grade.addColorStop(0, "rgba(255,214,158,.045)");
    grade.addColorStop(0.5, "rgba(255,255,255,0)");
    grade.addColorStop(1, "rgba(60,72,60,.075)");
    ctx.fillStyle = grade;
    ctx.fillRect(0, 0, w, h);

    const vg = ctx.createRadialGradient(w / 2, h * 0.52, Math.min(w, h) * 0.44, w / 2, h * 0.52, Math.max(w, h) * 0.84);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(16,24,34,.20)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // 장면 교체 직후 — 바뀌기 전 화면을 VAR_FADE 동안 겹쳐 지운다
    if (scene.prevFrame && scene.tSwitch) {
      const k = Math.min(1, (now - scene.tSwitch) / VAR_FADE);
      if (k < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - k;
        ctx.drawImage(scene.prevFrame, 0, 0, w, h);
        ctx.restore();
      } else {
        scene.prevFrame = null;
        scene.tSwitch = 0;
      }
    }

    // 안 쓰는 영상은 일시정지하고, 오래된 요소는 들어낸다
    sweepVideos(performance.now());
  }

  /* ---------- 사전 로드 ---------- */
  let preloaded = false;
  function preloadAll() {
    if (preloaded) return;
    preloaded = true;
    for (let i = 1; i <= TOTAL; i++) loadVariants(i);
  }
  function preloadAround(stage) {
    const s = clampStage(stage);
    [s - 1, s, s + 1].forEach(function (n) {
      if (n >= 1 && n <= TOTAL) loadVariants(n);
    });
  }

  CIV.diorama = {
    createScene, setStage, render, preloadAll, preloadAround, setProgress,
    stageImg, eraOf, TOTAL, VARIANTS: VARS, STEPS, stepsOf, variantOf,
    src: function (n, v) { return url(n, v); },
    videoSrc: function (n, v) {
      const set = VIDS[n];
      const f = set && set[v || lastV(n)];
      return f ? VID_DIR + f + "?v=" + ART : null;
    },
    hasVideo,
    ART: ART,
    /* 검증용 — 준비 안 된 새 그림을 기다리며 직전 프레임을 유지한 횟수 */
    runtime: function () { return { heldFrames: heldFrames }; },
    /* 검증용 — 살아 있는 영상 요소의 상태(재생/순위/순번) */
    videoState: function () {
      const now = performance.now();
      const out = [];
      for (const k in VIDEO_REC) {
        const r = VIDEO_REC[k];
        out.push({ k: Number(k), n: r.n, v: r.v, seq: r.seq, idle: Math.round(now - r.lastUsed),
          rank: vidRank(k), paused: r.el.paused, readyState: r.el.readyState,
          t: Math.round(r.el.currentTime * 100) / 100, inDom: !!r.el.parentNode,
          frameReady: videoReady(r.el) });
      }
      out.sort(function (a, b) { return b.seq - a.seq; });
      return out;
    },
  };
})();
