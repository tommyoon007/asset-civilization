/* =========================================================================
   자산 문명 — app.js
   계산 · UI · 상태 저장 · 장면 렌더 루프
   ========================================================================= */
(function () {
  "use strict";

  /* ---------- 오류 수집(검증용) ---------- */
  window.__errors = [];
  window.addEventListener("error", function (e) {
    window.__errors.push(String((e && e.message) || e));
  });
  window.addEventListener("unhandledrejection", function (e) {
    window.__errors.push("unhandledrejection: " + String((e && e.reason) || e));
  });
  const _err = console.error.bind(console);
  console.error = function () {
    window.__errors.push(Array.prototype.map.call(arguments, String).join(" "));
    _err.apply(null, arguments);
  };

  const CIV = window.CIV;
  // 장면 엔진: 일러스트 디오라마(우선) — 없으면 예전 헥사곤 엔진으로 폴백
  const SE = (CIV && (CIV.diorama || CIV.hex)) || null;
  const STATE_KEY = "assetciv.v1";
  /* 타임머신 구간 — 2021년 투자 시작부터 30년(2051년)까지 */
  const TM_START_YEAR = 2021;
  const TM_YEARS = 30;

  /* ---------- 18단계 ---------- */
  const STAGES = [
    { n: 1, ko: "원시 벌판", en: "Campfire Plains", d: "모닥불 하나, 사냥꾼 몇 명. 자산의 씨앗이 놓인 자리." },
    { n: 2, ko: "움막·수렵 캠프", en: "Primitive Huts", d: "가죽 천막과 공동 화덕. 식량을 쌓기 시작한다." },
    { n: 3, ko: "초가집 마을", en: "Thatched Village", d: "짚으로 엮은 지붕, 밀밭, 첫 번째 마을." },
    { n: 4, ko: "목조 촌락·풍차", en: "Timber Hamlet", d: "풍차가 돌고 시장이 열린다. 잉여가 생긴다." },
    { n: 5, ko: "청동기 토성 요새", en: "Bronze Fortress", d: "목책과 망루. 자산을 지키는 힘이 붙는다." },
    { n: 6, ko: "고대 석조 신전", en: "Ancient Temple", d: "돌기둥과 오벨리스크. 시간을 견디는 구조." },
    { n: 7, ko: "로마식 수로·원형극장", en: "Classical Citadel", d: "수로가 물을 나르고 극장에 사람이 모인다." },
    { n: 8, ko: "중세 성채·성벽", en: "Medieval Castle", d: "성벽 위 깃발. 왕관이 보이기 시작한다." },
    { n: 9, ko: "르네상스 대성당·광장", en: "Renaissance Cathedral", d: "첨탑과 장미창, 그리고 사람들로 찬 광장." },
    { n: 10, ko: "대항해 범선 항구", en: "Age of Sail Harbor", d: "돛을 올린 배가 먼 곳의 수익을 실어온다." },
    { n: 11, ko: "산업혁명 증기 도시", en: "Industrial Steam City", d: "굴뚝 연기와 증기기관차. 자산이 기계로 돈다." },
    { n: 12, ko: "근대 저택·철도역", en: "Victorian Rail Manor", d: "역이 들어서고 저택에 불이 켜진다." },
    { n: 13, ko: "전기 마천루·네온", en: "Art Deco Metropolis", d: "밤에도 꺼지지 않는 도시. 네온이 번진다." },
    { n: 14, ko: "현대 글래스 타워", en: "Modern Skyline", d: "유리로 된 하늘. 자본이 풍경이 된다." },
    { n: 15, ko: "첨단 스마트 에코시티", en: "Cyber Eco-City", d: "드론과 수직 정원이 공존하는 도시." },
    { n: 16, ko: "궤도 엘리베이터", en: "Orbital Elevator", d: "지상에서 궤도까지. 자산이 중력을 벗어난다." },
    { n: 17, ko: "달·화성 테라포밍", en: "Lunar & Mars Colony", d: "다른 행성의 땅에 돔을 세운다." },
    { n: 18, ko: "성간 우주정거장", en: "Interstellar Starport", d: "항성 사이를 오가는 정거장. 문명의 완성." },
  ];
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII"];

  /* 비교 지수 — cur 는 그 지수가 매겨지는 통화.
     화면 통화(원/달러)에 맞춰 날짜별 환율로 치환해 비교한다.
     color 는 그래프 선·칩 색이며, 얇은 선에서도 서로 구분되게 밝은 색만 쓴다. */
  const BENCH = {
    DJI:    { name: "다우지수",    short: "다우",      icon: "🏭", cur: "USD", note: "미국 30종목",  color: "#6ec8ff" },
    SPX:    { name: "S&P 500",   short: "S&P 500", icon: "📈", cur: "USD", note: "미국 대형주",  color: "#b79cff" },
    NDX:    { name: "나스닥 100",  short: "나스닥",    icon: "🚀", cur: "USD", note: "미국 기술주",  color: "#57e0b0" },
    KOSPI:  { name: "코스피",      short: "코스피",    icon: "🏙", cur: "KRW", note: "한국 종합",    color: "#ff9ad5" },
    KOSDAQ: { name: "코스닥",      short: "코스닥",    icon: "🧬", cur: "KRW", note: "한국 성장주",  color: "#ffbe4f" },
    N225:   { name: "닛케이 225",  short: "닛케이",    icon: "🗾", cur: "JPY", note: "일본 대형주",  color: "#cdf06a" },
    SSE:    { name: "상해종합",    short: "상해",      icon: "🀄", cur: "CNY", note: "중국 본토",    color: "#ff8f72" },
    DAX:    { name: "독일 DAX",   short: "DAX",     icon: "⚙️", cur: "EUR", note: "유럽 대표",    color: "#9aa8ff" },
    TGT:    { name: "목표 연이율",  short: "목표",      icon: "🎯", cur: "KRW", note: "복리 목표",    color: "#ffd166" },
  };
  /* 비교할 수 있는 지수 — 이 순서가 탭·칩·그래프 순서다 */
  const IDX = ["DJI", "SPX", "NDX", "KOSPI", "KOSDAQ", "N225", "SSE", "DAX"];
  /* 그래프에 처음부터 켜 두는 지수 — 선이 겹치지 않게 4개만 */
  const CHART_ON_DEFAULT = ["DJI", "SPX", "NDX", "KOSPI"];

  /* ---------- 예시 순입출금 (공개 기본값) ----------
     2021-01-01에 1억 원 한 번. 실제 계좌 기록은 공개 저장소에 두지 않는다.
     기기의 localStorage 나 #seed= 복원 링크로만 불러온다. */
  const DEFAULT_CASHFLOWS = [
    { date: "2021-01-01", amount: 100000000 }
  ];

  const FLOW_VERSION = 4;          // 기본 입출금 내역 버전 (4: 공개 예시 기본값)

  /* ---------- 기본값 ---------- */
  const DEFAULTS = {
    deposits: DEFAULT_CASHFLOWS,
    depositsVersion: FLOW_VERSION,
    depositsEdited: false,
    stageBase: 100000000,        // 18단계 눈금의 시작 금액(1억)
    currentValue: 150000000,
    targetRate: 0.15,
    goalMode: "amount",
    goalAmount: 1000000000,
    goalMult: 10,
    benchmark: "SPX",
    ccy: "KRW",
    chartOn: CHART_ON_DEFAULT.slice(),   // 그래프에 켜 둔 지수(자유롭게 추가·해제)
    tmMode: "target",
    tmPos: null,
    appReturn: 50,
    fxAvg: null,                 // #seed= 로 복원한 실제 환전 순평단(원) — 없으면 계산값
  };

  /* ---------- #seed= 로컬 복원 ----------
     주소 해시(#seed=...)는 서버로 전송되지 않는다. 여기서 한 번 풀어 localStorage 에
     저장하고 해시는 주소창에서 지운다. 이후에는 일반 주소나 홈 화면 앱으로 열어도
     이 기기에 저장된 값이 그대로 쓰인다.
     형식: base64url( 0xAC, ver=1,
        u32 currentValue, u32 goalAmount, u32 stageBase, u32 appReturn*100,
        u32 fxAvg*100, u16 targetRate*10000, u16 goalMult*10, u8 goalMode(0금액/1배수),
        u8 nDep,  nDep × (u16 입금일-2021-01-01, i32 입금액),
        u8 nAcct, nAcct × (u16 날짜-2021-01-01, u32 계좌 평가액) )            */
  const HIST_KEY = "assetciv.hist.v1";

  function seedDate(n) {
    return new Date(Date.UTC(2021, 0, 1) + n * 864e5).toISOString().slice(0, 10);
  }

  function decodeSeed(str) {
    let t = String(str).replace(/-/g, "+").replace(/_/g, "/");
    while (t.length % 4) t += "=";
    const bin = atob(t);
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    if (buf.length < 28 || buf[0] !== 0xac || buf[1] !== 1) throw new Error("seed header");
    const dv = new DataView(buf.buffer);
    let o = 2;
    const u32 = () => { const v = dv.getUint32(o, true); o += 4; return v; };
    const u16 = () => { const v = dv.getUint16(o, true); o += 2; return v; };
    const out = {
      currentValue: u32(),
      goalAmount: u32(),
      stageBase: u32(),
      appReturn: u32() / 100,
      fxAvg: u32() / 100,
      targetRate: u16() / 10000,
      goalMult: u16() / 10,
      goalMode: buf[o++] ? "mult" : "amount",
      deposits: [],
      acct: [],
      acctEnd: null,
    };
    const nDep = buf[o++];
    for (let i = 0; i < nDep; i++) {
      const day = u16();
      const amount = dv.getInt32(o, true); o += 4;
      out.deposits.push({ date: seedDate(day), amount: amount });
    }
    const nAcct = buf[o++];
    for (let i = 0; i < nAcct; i++) {
      const day = u16();
      const v = u32();
      out.acct.push([Number(seedDate(day).replace(/-/g, "")), v]);
    }
    return out;
  }

  function applySeedFromHash() {
    const m = /^#seed=([A-Za-z0-9\-_=]+)$/.exec(String(location.hash || ""));
    if (!m) return;
    let seed;
    try { seed = decodeSeed(m[1]); } catch (e) { return; }
    if (!seed.deposits.length || !(seed.currentValue > 0)) return;
    const s = JSON.parse(JSON.stringify(DEFAULTS));
    Object.assign(s, {
      deposits: seed.deposits,
      depositsEdited: true,          // 기본값 자동 교체가 건드리지 않게
      depositsVersion: FLOW_VERSION,
      stageBase: seed.stageBase || DEFAULTS.stageBase,
      currentValue: seed.currentValue,
      goalAmount: seed.goalAmount || DEFAULTS.goalAmount,
      goalMult: seed.goalMult || DEFAULTS.goalMult,
      goalMode: seed.goalMode || DEFAULTS.goalMode,
      targetRate: seed.targetRate,
      appReturn: seed.appReturn,
      fxAvg: seed.fxAvg,
      tmPos: null,
    });
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(s));
      if (seed.acct.length) {
        const lastYmd = String(seed.acct[seed.acct.length - 1][0]);
        localStorage.setItem(HIST_KEY, JSON.stringify({
          start: seedDate(0),
          end: lastYmd.slice(0, 4) + "-" + lastYmd.slice(4, 6) + "-" + lastYmd.slice(6, 8),
          acct: seed.acct,
        }));
      }
    } catch (e) { /* ignore */ }
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
  }

  applySeedFromHash();
  // 이미 열린 탭의 주소창에 #seed= 를 붙여넣은 경우 — 새로고침 없이 hashchange만 와도 바로 적용한다
  window.addEventListener("hashchange", () => {
    if (/^#seed=/.test(location.hash || "")) {
      applySeedFromHash();
      location.reload();
    }
  });

  let state = loadState();
  let DATA = null;
  let dataNote = "";

  /* ---------- 데이터 폴백(번들 실패 대비) ---------- */
  const FALLBACK = {
    last_trading_day: "2026-11-27",
    series: {
      DJI: { label: "다우지수", cur: "USD", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [30606.48, 33061.57, 50774.94] },
      SPX: { label: "S&P 500", cur: "USD", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [3756.07, 4221.02, 7297.49] },
      NDX: { label: "나스닥 100", cur: "USD", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [12888.28, 14441.51, 26726.39] },
      KOSPI: { label: "코스피", cur: "KRW", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [2873.47, 2569.17, 4915.68] },
      KOSDAQ: { label: "코스닥", cur: "KRW", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [968.42, 863.78, 708.99] },
      N225: { label: "닛케이 225", cur: "JPY", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [27444.17, 31148.01, 58711.11] },
      SSE: { label: "상해종합", cur: "CNY", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [3473.07, 3204.63, 3606.49] },
      DAX: { label: "독일 DAX", cur: "EUR", kind: "index", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [13718.78, 15853.66, 25441.24] },
      USDKRW: { label: "원/달러", cur: "USD", kind: "fx", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [1084.65, 1312.85, 1343.53] },
      USDJPY: { label: "엔/달러", cur: "USD", kind: "fx", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [103.226, 138.748, 159.281] },
      USDCNY: { label: "위안/달러", cur: "USD", kind: "fx", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [6.5317, 7.093, 6.664] },
      EURUSD: { label: "유로/달러", cur: "EUR", kind: "fx", dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [1.218, 1.0761, 1.0972] },
    },
  };

  /* 예전 기본값(1억 + 1.8억 두 건)인지 — 사용자가 직접 고친 내역은 건드리지 않는다 */
  function isLegacyDefaultFlows(deps) {
    if (!Array.isArray(deps) || deps.length !== 2) return false;
    return String(deps[0].date) === "2021-01-01" && Number(deps[0].amount) === 100000000 &&
      String(deps[1].date) === "2023-06-01" && Number(deps[1].amount) === 180000000;
  }

  /* 기본 데이터 버전이 올라가면, 손대지 않은 브라우저의 내역을 새 기본값으로 교체 */
  function migrateState(s) {
    if (!s || typeof s !== "object") return s;
    const ver = Number(s.depositsVersion) || 0;
    const deps = Array.isArray(s.deposits) ? s.deposits : [];
    // 예전 예시 기본값(1억 + 1.8억 두 건)만 예시로 바꾼다 — 직접 고친 내역은 건드리지 않는다
    const untouched = s.depositsEdited !== true && (deps.length === 0 || isLegacyDefaultFlows(deps));
    if (ver < FLOW_VERSION && untouched) {
      s.deposits = JSON.parse(JSON.stringify(DEFAULT_CASHFLOWS));
      s.depositsVersion = FLOW_VERSION;
      s.depositsEdited = false;
      // 직접 고친 적 없는 평가액·증권앱 수익률도 실저 수치로 맞춘다
      if (!(Number(s.currentValue) > 0) || Number(s.currentValue) === 530000000) s.currentValue = DEFAULTS.currentValue;
      if (!isFinite(Number(s.appReturn)) || Number(s.appReturn) === 74.03) s.appReturn = DEFAULTS.appReturn;
      try { localStorage.setItem(STATE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
    }
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULTS));
      const s = migrateState(JSON.parse(raw));
      const merged = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), s, {
        deposits: Array.isArray(s.deposits) && s.deposits.length
          ? s.deposits : JSON.parse(JSON.stringify(DEFAULT_CASHFLOWS)),
      });
      // 타임머신 위치(2021년 기준 경과 연수). 저장값이 없으면 '지금'에서 시작.
      merged.tmPos = (s.tmPos === null || s.tmPos === undefined || !isFinite(Number(s.tmPos)))
        ? null : Math.max(0, Math.min(TM_YEARS, Number(s.tmPos)));
      return merged;
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
  }
  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  /* ---------- 숫자·통화 포맷 ---------- */
  function nf(n) {
    const r = Math.round(n);
    return String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function wonText(v) {
    if (!isFinite(v)) return "—";
    const neg = v < 0;
    v = Math.abs(v);
    const eok = Math.floor(v / 1e8);
    const man = Math.round((v % 1e8) / 1e4);
    let s;
    if (eok > 0 && man > 0) s = eok + "억 " + nf(man) + "만원";
    else if (eok > 0) s = eok + "억원";
    else s = nf(Math.round(v / 1e4)) + "만원";
    return (neg ? "-" : "") + s;
  }
  /* 소수 둘째 자리 + 천 단위 쉼표 (1,200.00) */
  function fx2(v) {
    if (!isFinite(v)) return "—";
    const parts = Math.abs(v).toFixed(2).split(".");
    return (v < 0 ? "-" : "") + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + parts[1];
  }
  function usdText(v) {
    if (!isFinite(v)) return "—";
    return "$" + nf(Math.round(v));
  }
  /* 그 날짜의 원/달러 — 달러 보기에서 그래프·카드·타임머신이 같은 기준을 쓰게 한다 */
  function fxAt(ds) {
    if (ds) {
      const p = Number(priceAt("USDKRW", ds));        // 시세 원본(소수점 그대로)
      if (isFinite(p) && p > 0) return p;
      const f = Number(histAt("FX", ds));             // 기록에 저장된 환율(정수 반올림)
      if (isFinite(f) && f > 0) return f;
    }
    const now = Number(derived.fxNow);
    return (isFinite(now) && now > 0) ? now : 0;
  }
  /* 화면 통화로 표시 — ds 를 주면 그 날짜의 환율로 환산한다(그래프의 점과 같은 값) */
  function moneyAt(vKrW, ds) {
    if (!isFinite(vKrW)) return "—";
    if (state.ccy !== "USD") return wonText(vKrW);
    const f = fxAt(ds);
    return usdText(vKrW / (f > 0 ? f : 1));
  }
  function money(vKrW) {
    return moneyAt(vKrW, null);
  }

  /* ---------- 통화 치환 (지수 비교의 기준) ----------
     각 지수는 자기 통화로 매겨진다(코스피 원, 닛케이 엔, 상해 위안, DAX 유로 …).
     그래서 지수 값을 그 날짜의 환율로 원화/달러로 바꿔야 같은 자로 비교된다.
     usdPer = 그 통화 1단위의 달러 값, krwPer = 그 통화 1단위의 원화 값. */
  const FX_OF = {
    JPY: { key: "USDJPY", inv: true },    // 1엔 = 1/USDJPY 달러
    CNY: { key: "USDCNY", inv: true },
    EUR: { key: "EURUSD", inv: false },   // 1유로 = EURUSD 달러
  };
  function usdPer(cur, ds) {
    if (!cur || cur === "USD") return 1;
    if (cur === "KRW") {
      const f = fxAt(ds);
      return (isFinite(f) && f > 0) ? 1 / f : NaN;
    }
    const m = FX_OF[cur];
    if (!m) return 1;
    let p = Number(priceAt(m.key, ds));
    if (!isFinite(p) || p <= 0) p = Number(lastPrice(m.key));   // 그 날 시세가 없으면 최근값
    if (!isFinite(p) || p <= 0) return NaN;
    return m.inv ? 1 / p : p;
  }
  function krwPer(cur, ds) {
    const u = usdPer(cur, ds), f = fxAt(ds);
    return (isFinite(u) && isFinite(f) && f > 0) ? u * f : NaN;
  }
  /* 입출금 내역으로 그 지수를 샀다면 그 날짜에 몇 단위를 들고 있나(누적) */
  function unitsAt(key, ds) {
    const cur = (BENCH[key] && BENCH[key].cur) || "USD";
    let u = 0;
    const deps = state.deposits || [];
    for (let i = 0; i < deps.length; i++) {
      const dep = deps[i];
      if (String(dep.date) > ds) continue;
      const p0 = priceAt(key, dep.date);
      const r0 = krwPer(cur, dep.date);
      if (isFinite(p0) && p0 > 0 && isFinite(r0) && r0 > 0) u += (Number(dep.amount) / r0) / p0;
    }
    return u;
  }
  /* 그 지수를 그 입출금대로 샀다면 그 날짜의 평가액(원) */
  function idxValueKrw(key, ds) {
    const cur = (BENCH[key] && BENCH[key].cur) || "USD";
    const p = priceAt(key, ds), r = krwPer(cur, ds);
    return unitsAt(key, ds) * p * r;
  }
  function pct(v, digits) {
    if (!isFinite(v)) return "—";
    const d = digits === undefined ? 1 : digits;
    return (v >= 0 ? "+" : "") + (v * 100).toFixed(d) + "%";
  }

  /* ---------- 가격 조회 ---------- */
  function seriesOf(sym) {
    const s = (DATA && DATA.series) ? DATA.series[sym] : null;
    return s || FALLBACK.series[sym] || null;
  }
  function priceAt(sym, dateStr) {
    const s = seriesOf(sym);
    if (!s || !s.dates || !s.dates.length) return NaN;
    const dates = s.dates, close = s.close;
    if (!dates.length) return NaN;
    if (dateStr <= dates[0]) return close[0];
    if (dateStr >= dates[dates.length - 1]) return close[close.length - 1];
    let lo = 0, hi = dates.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (dates[mid] <= dateStr) lo = mid + 1;
      else hi = mid - 1;
    }
    // 휴장일이면 그 이전 마지막 종가를 그대로 쓴다(없는 가격을 만들지 않음)
    return close[Math.max(0, hi)];
  }
  const lastPrice = (sym) => {
    const s = seriesOf(sym);
    return (s && s.close && s.close.length) ? s.close[s.close.length - 1] : NaN;
  };

  function yearsBetween(a, b) {
    return (Date.parse(b) - Date.parse(a)) / (365.2425 * 864e5);
  }

  /* ---------- 계산 ---------- */
  function goalOf(deposits, st) {
    if (st.goalMode === "mult") {
      const p = deposits.reduce((s, d) => s + d.amount, 0);
      return Math.max(p * Math.max(1, st.goalMult), p + 1);
    }
    return Math.max(st.goalAmount, 1e7);
  }
  /* 18단계 눈금의 시작 금액 — 출금(음수)은 기준이 될 수 없으므로 고정 기준값을 쓴다 */
  function baseOf(deposits, st) {
    const fixed = Number(st && st.stageBase);
    if (isFinite(fixed) && fixed > 0) return fixed;
    let m = Infinity;
    for (let i = 0; i < deposits.length; i++) {
      const a = Number(deposits[i].amount);
      if (a > 0 && a < m) m = a;
    }
    return isFinite(m) ? m : 1e8;
  }
  function thresholdsFor(deposits, st) {
    const base = baseOf(deposits, st);
    const goal = goalOf(deposits, st);
    const arr = [];
    for (let i = 0; i < 18; i++) arr.push(base * Math.pow(goal / base, i / 17));
    return arr;
  }
  function stageOf(v, th) {
    let s = 1;
    for (let i = 0; i < th.length; i++) if (v >= th[i] * 0.999) s = i + 1;
    return s;
  }
  /* XIRR — 입금은 음수, 출금은 양수(내 통장으로 들어온 돈)로 넣는다.
     중간에 출금이 섞여 부호가 여러 번 바뀌므로, 먼저 부호가 바뀌는 구간을 찾고 그 안에서 이분한다. */
  function xirr(flows) {
    if (!flows.length) return NaN;
    const t0 = flows[0].when;
    const npv = (r) => flows.reduce((s, f) => s + f.v / Math.pow(1 + r, yearsBetween(t0, f.when)), 0);
    let anyIn = false, anyOut = false;
    for (let i = 0; i < flows.length; i++) {
      if (flows[i].v > 0) anyIn = true;
      if (flows[i].v < 0) anyOut = true;
    }
    if (!anyIn || !anyOut) return NaN;

    let lo = -0.9999, hi = 10;
    let fLo = npv(lo), fHi = npv(hi);
    if (!isFinite(fLo) || !isFinite(fHi) || fLo * fHi > 0) {
      // 구간을 넓게 훑어 부호가 바뀌는 곳을 찾는다
      lo = -0.9999; fLo = npv(lo);
      let found = false;
      for (let k = 1; k <= 300; k++) {
        const r = -0.9999 + (k / 300) * 20.9999;
        const f = npv(r);
        if (!isFinite(f)) continue;
        if (fLo * f <= 0) { hi = r; fHi = f; found = true; break; }
        lo = r; fLo = f;
      }
      if (!found) return NaN;
    }
    for (let i = 0; i < 160; i++) {
      const mid = (lo + hi) / 2;
      const fm = npv(mid);
      if (Math.abs(fm) < 1e-6) return mid;
      if (fLo * fm <= 0) { hi = mid; fHi = fm; } else { lo = mid; fLo = fm; }
    }
    return (lo + hi) / 2;
  }

  let derived = {};

  function compute() {
    // 기기에 저장한 기록이 마지막 거래일보다 뒤면 그 날을 '오늘'로 본다
    const today = (HIST && HIST.end && HIST.end > DATA.last_trading_day) ? HIST.end : DATA.last_trading_day;
    const fxLast = lastPrice("USDKRW");
    // 모든 숫자가 같은 환율을 쓰게 '평가일(마지막 거래일)'의 환율을 쓴다 —
    // 그래야 카드·그래프·범례가 서로 나누어도 딱 맞는다
    const fxEv = Number(priceAt("USDKRW", today));
    const fxNow = (isFinite(fxEv) && fxEv > 0) ? fxEv : fxLast;
    const principal = state.deposits.reduce((s, d) => s + d.amount, 0);
    const th = thresholdsFor(state.deposits, state);

    const myFlow = state.deposits.map((d) => ({ when: d.date, v: -d.amount }))
      .concat([{ when: today, v: state.currentValue }]);
    const myXirr = xirr(myFlow);

    /* ---------- 달러 기준 (＄ 달러 보기) ----------
       입출금을 그 날 환율로 나눈 달러가 실제 달러 원금이다.
       원화 수익률은 환차를 빼고, 달러 수익률은 환차까지 반영하므로 둘은 당연히 다르다. */
    const fxOf = (ds) => {
      const p = Number(priceAt("USDKRW", ds));
      if (isFinite(p) && p > 0) return p;
      const f = Number(histAt("FX", ds));
      if (isFinite(f) && f > 0) return f;
      return fxNow;
    };
    const depUsdFlow = state.deposits.map((dd) => {
      const f0 = fxOf(dd.date);
      return { when: dd.date, v: -(f0 > 0 ? dd.amount / f0 : 0) };
    });
    const principalUsd = depUsdFlow.reduce((s, f) => s - f.v, 0);
    const usdNow = state.currentValue / fxNow;
    const myXirrUsd = xirr(depUsdFlow.concat([{ when: today, v: usdNow }]));
    const myRetUsd = principalUsd > 0 ? usdNow / principalUsd - 1 : 0;

    const bench = {};
    for (const key of IDX) {
      if (!seriesOf(key)) continue;                      // 시세가 없는 지수는 건너뛴다
      const cur = BENCH[key].cur;
      const units = unitsAt(key, today);
      const krw = units * lastPrice(key) * krwPer(cur, today);
      const usd = units * lastPrice(key) * usdPer(cur, today);
      const flow = state.deposits.map((dd) => ({ when: dd.date, v: -dd.amount }))
        .concat([{ when: today, v: krw }]);
      bench[key] = {
        krw, usd: isFinite(krw) ? krw / fxNow : NaN,
        ret: (principal > 0 && isFinite(krw)) ? krw / principal - 1 : 0,
        xirr: xirr(flow),
        // 달러 보기에서 내 문명과 같은 자로 비교하도록 달러 기준 수익률·연이율도 함께
        retUsd: (principalUsd > 0 && isFinite(usd)) ? usd / principalUsd - 1 : 0,
        xirrUsd: xirr(depUsdFlow.concat([{ when: today, v: usd }])),
        price0: priceAt(key, state.deposits[0].date),
        price0Date: state.deposits[0].date,
        priceNow: lastPrice(key),
      };
    }
    // 내 달러 평단 — 각 입출금 날짜의 실제 환율로 환산한 달러 합으로 나눈다
    //   순입금 원화 합계 ÷ (입출금 원화를 그 날 환율로 바꾼 달러 합계)
    let fxKol = 0, fxUsd = 0;
    for (const d of state.deposits) {
      const f0 = priceAt("USDKRW", d.date);
      if (!isFinite(f0) || f0 <= 0) continue;
      fxKol += d.amount;
      fxUsd += d.amount / f0;
    }
    let fxAvg;
    if (fxUsd > 0) {
      fxAvg = fxKol / fxUsd;
    } else {
      // 출금이 많아 분모가 0 이하이면 입금 가중 평균으로 폴백
      let w = 0, sum = 0;
      for (const d of state.deposits) {
        const a = Number(d.amount);
        if (!(a > 0)) continue;
        const f0 = priceAt("USDKRW", d.date);
        w += a;
        sum += a * (isFinite(f0) && f0 > 0 ? f0 : fxNow);
      }
      fxAvg = w > 0 ? sum / w : fxNow;
    }
    // #seed= 로 저장된 실제 환전 순평단이 있으면 그 값을 그대로 쓴다
    const fxSaved = Number(state.fxAvg);
    const fxReal = isFinite(fxSaved) && fxSaved > 0;
    if (fxReal) fxAvg = fxSaved;

    let tgt = 0;
    for (const d of state.deposits) tgt += d.amount * Math.pow(1 + state.targetRate, yearsBetween(d.date, today));
    bench.TGT = {
      krw: tgt, usd: tgt / fxNow,
      ret: principal > 0 ? tgt / principal - 1 : 0,
      retUsd: principalUsd > 0 ? (tgt / fxNow) / principalUsd - 1 : 0,
      xirr: state.targetRate,
      xirrUsd: state.targetRate,
      priceNow: 0, price0: 0,
    };

    derived = {
      today, fxNow, fxAvg, fxReal, fxUsd, principal, th,
      nowPos: HIST ? Math.max(0, Math.min(TM_YEARS, yearsBetween(HIST_START, HIST.end))) : 5.9,
      myStage: stageOf(state.currentValue, th),
      myXirr,
      myRet: principal > 0 ? state.currentValue / principal - 1 : 0,
      principalUsd, myRetUsd, myXirrUsd,
      bench,
      goal: goalOf(state.deposits, state),
      usdNow: usdNow,
      lastDay: today,
      fyStart: state.deposits[0] ? priceAt("USDKRW", state.deposits[0].date) : fxNow,
    };
    return derived;
  }

  /* ---------- 장면 ---------- */
  let sceneMine = null, sceneRival = null;

  function stageName(n) { return STAGES[Math.max(0, Math.min(17, n - 1))]; }

  /* 단계 내 진행률 0~1 — 그 단계 눈금의 아래~위 사이 비율.
     이 값이 건물 그림의 변형을 고른다 (0.33 미만 착공 · 0.66 미만 증축 · 그 위 완공).
     18단계는 최종 목표에 닿은 상태라 70%에서 시작해 목표+30%에서 완성된다.
     → 성간 우주정거장에 들어서는 순간 이미 완공 그림이라 웅장하게 보인다. */
  function progOf(v, th, st) {
    const lo = th[Math.max(0, st - 1)];
    if (st >= 18) {
      const hi = lo * 1.30;
      if (!(hi > lo)) return 1;
      return Math.max(0, Math.min(1, 0.70 + 0.30 * (v - lo) / (hi - lo)));
    }
    const hi = th[st];
    if (!(hi > lo)) return 1;
    return Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  }

  function setSceneStage(scene, st) {
    if (!scene || !SE) return;
    if (scene.stage !== st) {
      const from = scene.stage;
      SE.setStage(scene, st);
      scene.flash = performance.now();
      // 새 단계와 방금 지나온 단계의 세 변형(-1/-2/-3)을 모두 미리 받아 둔다
      if (SE.preloadAround) { SE.preloadAround(st); SE.preloadAround(from); }
    }
  }

  /* ---------- 렌더링 ---------- */
  const $ = (id) => document.getElementById(id);

  function renderHero(d) {
    const st = stageName(d.myStage);
    const usdView = state.ccy === "USD";
    $("myRoman").textContent = ROMAN[d.myStage - 1];
    $("myStageName").textContent = st.ko;
    $("myAmount").textContent = money(state.currentValue);
    const rEl = $("myReturn");
    const retShown = usdView ? d.myRetUsd : d.myRet;
    rEl.textContent = pct(retShown);
    rEl.className = "chip " + (retShown >= 0 ? "up" : "down");
    rEl.title = usdView
      ? "달러 기준 누적 수익률 — 입금일 환율로 바꾼 달러 원금 대비 지금 달러 평가액"
      : "원화 기준 누적 수익률 — 순입금 대비 지금 평가액";
    const pEl = $("myPrincipal");
    pEl.textContent = usdView ? usdText(d.principalUsd) : money(d.principal);
    pEl.title = usdView
      ? "입출금을 그 날 환율로 나눈 달러 순입금 합계"
      : "입출금 원화 합계";
    const cagrShown = usdView ? d.myXirrUsd : d.myXirr;
    $("myCagr").textContent = isFinite(cagrShown) ? "연 " + (cagrShown * 100).toFixed(1) + "%" : "연 —";
    $("myCagr").title = usdView ? "달러 현금흐름으로 계산한 연환산 수익률(XIRR)" : "원화 현금흐름으로 계산한 연환산 수익률(XIRR)";
    // 반대 통화를 함께 보여 준다 — 원화 보기에서는 달러, 달러 보기에서는 원화
    $("myFx").textContent = state.ccy === "USD" ? wonText(state.currentValue) : usdText(d.usdNow);
    $("myFx").title = state.ccy === "USD" ? "원화로 환산한 금액" : "달러로 환산한 금액";
    if ($("myFxAvg")) {
      const fxA = Number(d.fxAvg);
      $("myFxAvg").textContent = isFinite(fxA) && fxA > 0 ? "환율 평단 " + nf(Math.round(fxA)) + "원" : "환율 평단 —";
      if (d.fxReal && isFinite(fxA) && fxA > 0) {
        const chg = (d.fxNow / fxA - 1) * 100;
        $("myFxAvg").title = "이 기기에 저장된 환전 순평단 " + fx2(fxA) +
          "원 · 현재 " + fx2(d.fxNow) + "원 (" + (chg >= 0 ? "+" : "") + chg.toFixed(1) + "%)";
      } else {
        $("myFxAvg").title = "순입금 원화 합계 ÷ 입출금 날짜 환율로 환산한 달러 합계 = " +
          (isFinite(fxA) ? fx2(fxA) : "—") + "원 · 현재 " + fx2(d.fxNow) + "원";
      }
    }
    if ($("myAppRet")) {
      const ar = Number(state.appReturn);
      $("myAppRet").textContent = isFinite(ar) && ar > 0 ? "증권앱 " + ar.toFixed(2) + "%" : "증권앱 —";
    }

    const lo = d.th[d.myStage - 1];
    const hi = d.myStage < 18 ? d.th[d.myStage] : null;
    let p = hi ? (state.currentValue - lo) / (hi - lo) : 1;
    p = Math.max(0.02, Math.min(1, p));
    $("stageBar").style.width = (p * 100).toFixed(1) + "%";
    $("stageCap").textContent = hi
      ? "다음 단계 " + ROMAN[d.myStage] + " → " + stageName(d.myStage + 1).ko + "까지 " + money(Math.max(0, hi - state.currentValue))
      : "최종 단계 " + stageName(18).ko + " · 문명 완성";

    $("factDate").textContent = d.today.replace(/-/g, ".");
    $("factFx").textContent = d.fxNow.toFixed(2);
    $("factGoal").textContent = money(d.goal).replace("원", "");
    $("factPct").textContent = ((state.currentValue / d.goal) * 100).toFixed(1) + "%";
  }

  /* ---------- 실제 계좌 역사 (2021-01-01 ~ 2026-11-27) ---------- */
  const HIST_START = "2021-01-01";
  let HIST = null;          // 화면에 쓰는 계좌 역사(저장 기록을 얹은 것)
  let HIST_BASE = null;     // 원본(시세 번들 또는 #seed= 로 만든 역사) — 저장 기록을 지웠을 때 되돌아갈 바탕
  let PUBLIC_HIST = null;   // 공개 계좌 역사(예시) — 기기에 기록이 적을 때의 바탕
  let USER_PTS = [];        // 이 기기에서 직접 저장한 [YYYYMMDD, 평가액]

  function histArr(key) {
    return (HIST && HIST.series && HIST.series[key]) ? HIST.series[key].v : null;
  }
  function histIndex(key, ds) {
    const arr = histArr(key);
    if (!arr || !arr.length) return -1;
    const k = Number(String(ds).replace(/-/g, ""));
    let lo = 0, hi = arr.length - 1;
    if (k <= arr[0][0]) return 0;
    if (k >= arr[hi][0]) return hi;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid][0] <= k) lo = mid + 1; else hi = mid - 1;
    }
    return Math.max(0, hi);
  }
  /* 월별 날짜 축 — 시작일 + 매월 말일 + 마지막 날(저장된 실기록이 없을 때 쓰는 눈금) */
  function monthGrid(startDs, endDs) {
    const out = [startDs];
    let y = Number(startDs.slice(0, 4)), m = Number(startDs.slice(5, 7));
    for (let guard = 0; guard < 400; guard++) {
      const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);   // m월의 말일
      if (last >= endDs) break;
      if (last > out[out.length - 1]) out.push(last);
      if (m === 12) { y += 1; m = 1; } else m += 1;
    }
    if (out[out.length - 1] !== endDs) out.push(endDs);
    return out;
  }

  /* 입출금 내역(내 자산)과 공개 시세로 그래프·타임머신 계열을 만든다.
     local.acct(저장된 월별 실기록)가 있으면 그 평가액을 그대로 쓰고, 없으면
     입출금 위에 지수 흐름을 얹어 마지막 값이 현재 평가액에 정확히 닿는 곡선을 만든다.
     지수(DJI·SPX·NDX)는 언제나 이 기기의 입출금 내역으로 계산한다 — 그래서
     그래프 범례·요약 카드·타임머신이 같은 숫자를 가리킨다. */
  function buildLocalHist(local) {
    if (!DATA || !DATA.series) return null;
    const rows = (local && Array.isArray(local.acct) && local.acct.length) ? local.acct : null;
    const deps = (state.deposits || []).filter((d) => d && isFinite(Number(d.amount)) && d.date)
      .slice().sort((a, b) => (a.date < b.date ? -1 : (a.date > b.date ? 1 : 0)));
    if (!rows && !deps.length) return null;
    let endDs = rows ? isoOf(rows[rows.length - 1][0]) : (DATA.last_trading_day || FALLBACK.last_trading_day);
    if (!rows && deps.length && deps[deps.length - 1].date > endDs) endDs = deps[deps.length - 1].date;
    const dates = rows
      ? rows.map((r) => isoOf(r[0]))
      : monthGrid(deps[0].date, endDs);
    const est = !rows;
    const keys = IDX.filter((k) => seriesOf(k));
    const ser = { ACCT: [], ACCTUSD: [], FX: [], CUM: [], TGT: [] };
    keys.forEach((k) => { ser[k] = []; });
    const units = {};                            // 그 날짜까지의 입출금만큼 산 지수 수량(누적)
    keys.forEach((k) => { units[k] = 0; });
    const cumArr = [], mktArr = [];
    let cum = 0, ci = 0;
    for (let i = 0; i < dates.length; i++) {
      const ds = dates[i];
      while (ci < deps.length && String(deps[ci].date) <= ds) {
        const dep = deps[ci];
        cum += Number(dep.amount);
        for (let ki = 0; ki < keys.length; ki++) {
          const k = keys[ki];
          const p0 = priceAt(k, dep.date);
          const r0 = krwPer(BENCH[k].cur, dep.date);
          if (isFinite(p0) && p0 > 0 && isFinite(r0) && r0 > 0) units[k] += (Number(dep.amount) / r0) / p0;
        }
        ci++;
      }
      const ymd = ymdOf(ds);
      const f = priceAt("USDKRW", ds);
      ser.FX.push([ymd, Math.round(f)]);
      ser.CUM.push([ymd, Math.round(cum)]);
      for (let ki = 0; ki < keys.length; ki++) {
        const k = keys[ki];
        const r = krwPer(BENCH[k].cur, ds);
        const v = units[k] * priceAt(k, ds) * r;
        ser[k].push([ymd, isFinite(v) ? Math.round(v) : 0]);
      }
      let t = 0;
      for (let j = 0; j < deps.length; j++) {
        if (String(deps[j].date) <= ds) t += Number(deps[j].amount) * Math.pow(1 + state.targetRate, yearsBetween(deps[j].date, ds));
      }
      ser.TGT.push([ymd, Math.round(t)]);
      cumArr.push(Math.round(cum));
      mktArr.push(ser.SPX && ser.SPX.length ? ser.SPX[ser.SPX.length - 1][1] : 0);
    }
    const endVal = Number(state.currentValue);
    const endCum = cumArr.length ? cumArr[cumArr.length - 1] : 0;
    const endMkt = mktArr.length ? mktArr[mktArr.length - 1] : 0;
    const den = endMkt - endCum;
    const alpha = (isFinite(endVal) && den) ? (endVal - endCum) / den : null;
    for (let i = 0; i < dates.length; i++) {
      const ymd = ymdOf(dates[i]);
      let val;
      if (rows) {
        val = Math.round(Number(rows[i][1]));
      } else {
        // 입출금 위에 시장 흐름을 얹어, 마지막 점이 내 현재 평가액과 정확히 겹치게 한다
        val = (alpha === null || !isFinite(alpha))
          ? cumArr[i]
          : cumArr[i] + alpha * (mktArr[i] - cumArr[i]);
        if (i === dates.length - 1) val = endVal;
        val = Math.max(0, Math.round(val));
      }
      ser.ACCT.push([ymd, val]);
      const f = ser.FX[i][1] || 1;
      ser.ACCTUSD.push([ymd, Math.round(val / f)]);
    }
    const label = { ACCT: "내 계좌(원)", ACCTUSD: "내 계좌(달러)", FX: "원/달러", CUM: "누적 순입금(원)", TGT: "목표 연이율" };
    keys.forEach((k) => { label[k] = BENCH[k].name; });
    const out = { local: !est, est: est, start: dates[0], end: endDs, series: {} };
    Object.keys(ser).forEach((k) => { out.series[k] = { label: label[k], v: ser[k] }; });
    return out;
  }

  /* ---------- 날짜별 평가액 기록 (이 브라우저에만 · HIST_KEY) ----------
     저장 구조: { start, end, acct:[[YYYYMMDD, 평가액]...], user:[YYYYMMDD...] }
     acct 는 #seed= 로 받은 기록과 섞여 있고, user 는 이 화면에서 직접 저장한 날짜만 담는다. */
  function readHistStore() {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      return (o && Array.isArray(o.acct)) ? o : null;
    } catch (e) { return null; }
  }
  function ymdOf(ds) { return Number(String(ds).replace(/-/g, "")); }
  function isoOf(ymd) {
    const t = String(ymd);
    return t.slice(0, 4) + "-" + t.slice(4, 6) + "-" + t.slice(6, 8);
  }
  function todayIso() {
    const t = new Date();
    return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  }
  function userPointList() {
    const o = readHistStore();
    if (!o) return [];
    const map = {};
    o.acct.forEach(function (r) { map[Number(r[0])] = Number(r[1]); });
    const list = Array.isArray(o.user) ? o.user : [];
    return list.map(Number)
      .filter(function (k) { return isFinite(map[k]) && map[k] > 0; })
      .map(function (k) { return [k, map[k]]; })
      .sort(function (a, b) { return a[0] - b[0]; });
  }

  /* 저장한 날짜를 계좌 역사에 얹는다 — 같은 날짜는 저장값이 이기고,
     마지막 기록보다 뒤 날짜는 지수도 그날 시세 비율로 늘려 준다. */
  function mergeUserPoints(base, pts) {
    if (!base || !base.series || !base.series.ACCT || !pts || !pts.length) return base;
    const ser = {};
    Object.keys(base.series).forEach(function (k) {
      ser[k] = { label: base.series[k].label, v: base.series[k].v.map(function (r) { return [r[0], r[1]]; }) };
    });
    const acct = ser.ACCT.v;
    const idxKeys = IDX.filter((k) => ser[k]);
    ["ACCTUSD", "FX", "CUM", "TGT"].forEach(function (k) {
      if (!ser[k]) ser[k] = { label: k, v: [] };
    });
    for (let p = 0; p < pts.length; p++) {
      const ymd = Number(pts[p][0]);
      const val = Math.round(Number(pts[p][1]));
      if (!(val > 0)) continue;
      const ds = isoOf(ymd);
      const last = acct.length ? acct[acct.length - 1] : null;
      if (!last || ymd > last[0]) {
        const f = priceAt("USDKRW", ds);
        const prevDs = last ? isoOf(last[0]) : HIST_START;
        const cum = ser.CUM.v.length ? ser.CUM.v[ser.CUM.v.length - 1][1] : 0;
        idxKeys.forEach(function (k) {
          const arr = ser[k] && ser[k].v;
          if (!arr) return;
          const lv = arr.length ? arr[arr.length - 1][1] : 0;
          const p0 = priceAt(k, prevDs);
          const p1 = priceAt(k, ds);
          const r0 = krwPer(BENCH[k].cur, prevDs);
          const r1 = krwPer(BENCH[k].cur, ds);
          arr.push([ymd, Math.round(lv * (p0 > 0 ? p1 / p0 : 1) * (r0 > 0 ? r1 / r0 : 1))]);
        });
        let t = 0;
        for (let i = 0; i < state.deposits.length; i++) {
          const dp = state.deposits[i];
          if (dp.date <= ds) t += Number(dp.amount) * Math.pow(1 + state.targetRate, yearsBetween(dp.date, ds));
        }
        ser.TGT.v.push([ymd, Math.round(t)]);
        ser.CUM.v.push([ymd, cum]);
        ser.FX.v.push([ymd, Math.round(f)]);
        acct.push([ymd, val]);
        ser.ACCTUSD.v.push([ymd, Math.round(val / (f > 0 ? f : 1))]);
      } else {
        let i = 0;
        while (i < acct.length && Number(acct[i][0]) < ymd) i++;
        if (acct[i] && Number(acct[i][0]) === ymd) {
          acct[i][1] = val;
          const f = priceAt("USDKRW", ds) || 1;
          if (ser.ACCTUSD.v[i]) ser.ACCTUSD.v[i][1] = Math.round(val / f);
        } else {
          const f = priceAt("USDKRW", ds) || 1;
          acct.splice(i, 0, [ymd, val]);
          ser.ACCTUSD.v.splice(i, 0, [ymd, Math.round(val / f)]);
        }
      }
    }
    const endYmd = acct[acct.length - 1][0];
    return Object.assign({}, base, { series: ser, end: isoOf(endYmd) });
  }

  /* 공개 예시 상태인가 — 입출금 1억(2021-01-01) · 평가액 1억 5,000만원일 때만
     data/account_history.json(공개 예시 기록)을 쓴다. 실제 숫자가 들어 있으면
     절대 공개 예시와 섞지 않고, 이 기기의 입출금 내역으로 다시 계산한다. */
  function isExampleState() {
    const deps = state.deposits || [];
    if (deps.length !== 1) return false;
    if (String(deps[0].date) !== "2021-01-01" || Number(deps[0].amount) !== 100000000) return false;
    return Number(state.currentValue) === Number(DEFAULTS.currentValue);
  }

  /* 계좌 기록의 출처를 한 줄로 — 타임머신 안내 문구에 쓴다 */
  function histSourceLabel() {
    if (!HIST) return "예시 계좌 기록";
    if (HIST.est) return "입출금 내역으로 계산한 기록";
    return HIST.local ? "저장된 계좌 기록" : "예시 계좌 기록";
  }

  /* 계좌 기록(HIST)에 없는 지수 계열은 입출금 내역으로 채운다 —
     공개 예시 기록은 다우·S&P500·나스닥100만 갖고 있어서, 코스피·코스닥·닛케이·상해·DAX를
     타임머신 과거 화면에서 고르면 "0만원"이 되던 문제를 막는다. */
  function ensureIdxSeries(base) {
    if (!base || !base.series || !base.series.ACCT || !base.series.ACCT.v || !base.series.ACCT.v.length) return base;
    const rows = base.series.ACCT.v;
    IDX.forEach(function (k) {
      if (base.series[k] && base.series[k].v && base.series[k].v.length) return;
      const arr = [];
      for (let i = 0; i < rows.length; i++) {
        const v = idxValueKrw(k, isoOf(rows[i][0]));
        arr.push([rows[i][0], isFinite(v) ? Math.round(v) : 0]);
      }
      base.series[k] = { label: BENCH[k].name, v: arr };
    });
    return base;
  }

  function rebuildHistory() {
    USER_PTS = userPointList();
    // 월별 실제 기록(#seed= · 직접 저장)이 있으면 그 값을 그대로 쓰고, 없으면
    // 공개 예시(기본 상태일 때만) 또는 내 입출금 내역으로 계산한 기록을 쓴다.
    const local = readHistStore();
    let base = null;
    if (local && local.acct.length >= 8) base = buildLocalHist({ acct: local.acct });
    if (!base && window.__ACCT_DATA && window.__ACCT_DATA.series && window.__ACCT_DATA.series.ACCT) {
      base = window.__ACCT_DATA;
    }
    if (!base && isExampleState() && PUBLIC_HIST) base = PUBLIC_HIST;
    if (!base) base = buildLocalHist(null);
    if (base) { ensureIdxSeries(base); HIST_BASE = base; }
    HIST = mergeUserPoints(HIST_BASE || HIST, USER_PTS);
    CHART.dirty = true;
  }

  /* 오늘(날짜) 기록 저장 — localStorage 의 HIST_KEY 에만 쓴다(공개 저장소에는 아무것도 보내지 않음) */
  function saveUserRecord(dateStr, value) {
    const ymd = ymdOf(dateStr);
    const v = Math.round(Number(value));
    if (!/^\d{8}$/.test(String(ymd))) return { ok: false, msg: "날짜를 골라 주세요." };
    if (!(v > 0)) return { ok: false, msg: "평가액을 숫자로 넣어 주세요." };
    let o = readHistStore();
    if (!o) o = { start: HIST_START, end: "", acct: [] };
    if (!Array.isArray(o.acct)) o.acct = [];
    if (!Array.isArray(o.user)) o.user = [];
    const i = o.acct.findIndex(function (r) { return Number(r[0]) === ymd; });
    if (i >= 0) o.acct[i] = [ymd, v]; else o.acct.push([ymd, v]);
    o.acct.sort(function (a, b) { return a[0] - b[0]; });
    if (o.user.indexOf(ymd) < 0) o.user.push(ymd);
    o.user.sort(function (a, b) { return a - b; });
    o.end = isoOf(o.acct[o.acct.length - 1][0]);
    try { localStorage.setItem(HIST_KEY, JSON.stringify(o)); }
    catch (e) { return { ok: false, msg: "저장 공간을 쓰지 못했습니다." }; }
    rebuildHistory();
    const isLatest = HIST && HIST.end === isoOf(ymd);
    if (isLatest) { state.currentValue = v; saveState(); }
    setSliderToNow();
    renderAll();
    renderCodex();
    return {
      ok: true,
      latest: isLatest,
      msg: "저장했습니다 · " + ymLabel(isoOf(ymd)) + " " + wonText(v) +
        (isLatest ? " · 현재 평가액도 함께 바꿨습니다" : " · 지난 날짜 기록으로 저장했습니다")
    };
  }

  function deleteUserRecord(ymd) {
    const o = readHistStore();
    if (!o) return;
    const k = Number(ymd);
    const wasLatest = !!(HIST && HIST.end === isoOf(k));
    o.acct = (o.acct || []).filter(function (r) { return Number(r[0]) !== k; });
    o.user = (o.user || []).filter(function (x) { return Number(x) !== k; });
    o.end = o.acct.length ? isoOf(o.acct[o.acct.length - 1][0]) : "";
    try { localStorage.setItem(HIST_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ }
    rebuildHistory();
    if (wasLatest) {
      const arr = HIST && HIST.series.ACCT ? HIST.series.ACCT.v : [];
      const lastV = arr.length ? arr[arr.length - 1][1] : NaN;
      if (isFinite(lastV)) { state.currentValue = lastV; saveState(); }
    }
    setSliderToNow();
    renderAll();
    renderCodex();
  }

  function renderRecList() {
    const host = $("recList");
    if (!host) return;
    const list = USER_PTS.slice(-6).reverse();
    host.innerHTML = list.length ? list.map(function (row) {
      return '<div class="rec-item"><span>' + isoOf(row[0]) + '</span><b>' + wonText(row[1]) + '</b>' +
        '<button type="button" class="rec-del" data-ymd="' + row[0] + '" title="이 기록 삭제" aria-label="' +
        isoOf(row[0]) + ' 기록 삭제">✕</button></div>';
    }).join("") : '<div class="rec-empty">저장된 기록이 없습니다.</div>';
    Array.prototype.forEach.call(host.querySelectorAll(".rec-del"), function (b) {
      b.addEventListener("click", function () {
        deleteUserRecord(Number(b.getAttribute("data-ymd")));
        renderRecList();
        $("recMsg").textContent = "기록을 삭제했습니다.";
      });
    });
  }

  function histAt(key, ds) {
    const arr = histArr(key);
    const i = histIndex(key, ds);
    return i < 0 ? NaN : arr[i][1];
  }
  function histDate(ds) {
    const arr = histArr("ACCT");
    const i = histIndex("ACCT", ds);
    if (i < 0) return ds;
    const t = String(arr[i][0]);
    return t.slice(0, 4) + "-" + t.slice(4, 6) + "-" + t.slice(6, 8);
  }
  function dateAtPos(pos) {
    const ms = Date.UTC(TM_START_YEAR, 0, 1) + Math.round(pos * 365.2425) * 864e5;
    return new Date(ms).toISOString().slice(0, 10);
  }
  function ymLabel(ds) {
    const y = ds.slice(0, 4), m = Number(ds.slice(5, 7)), d = Number(ds.slice(8, 10));
    return y + "년 " + m + "월 " + d + "일";
  }

  function renderArena(d) {
    const b = BENCH[state.benchmark];
    const nowPos = d.nowPos;
    const pos = Math.max(0, Math.min(TM_YEARS, Number(state.tmPos == null ? nowPos : state.tmPos)));
    // 슬라이더 0.1년(약 5주) 눈금 — 지금 위치(nowPos)에서 0.05년 안의 눈금은 '지금'으로 본다
    const isPast = pos < nowPos - 0.05;
    // 실현 수익률 모드 — 고른 통화로 매긴 연이율을 쓴다(달러 보기면 달러 XIRR)
    const usdView = state.ccy === "USD";
    const myReal = usdView && isFinite(d.myXirrUsd) ? d.myXirrUsd : d.myXirr;
    const myRate = state.tmMode === "target" ? state.targetRate : (isFinite(myReal) ? myReal : state.targetRate);

    let myValue, bValue, bRate = 0, shownDate = null, sub = "";

    if (isPast) {
      // 실제 기록: 그날의 계좌 평가액과 그날의 지수
      shownDate = histDate(dateAtPos(pos));
      myValue = histAt("ACCT", shownDate);
      if (!isFinite(myValue)) myValue = state.currentValue;
      bValue = histAt(state.benchmark, shownDate);
      if (!isFinite(bValue)) bValue = 0;
      sub = ymLabel(shownDate) + " · 실제 기록";
    } else {
      const yrs = Math.max(0, pos - nowPos);
      // 슬라이더 0.1년 눈금이 실제 위치(nowPos)와 0.05년 안에서 어긋난 '지금' 구간에는 미래 복리를 얹지 않는다
      const isNow = yrs < 0.050001;
      myValue = isNow ? state.currentValue : state.currentValue * Math.pow(1 + myRate, yrs);
      bRate = state.benchmark === "TGT" ? state.targetRate
        : (usdView && isFinite(d.bench[state.benchmark].xirrUsd) ? d.bench[state.benchmark].xirrUsd
          : (isFinite(d.bench[state.benchmark].xirr) ? d.bench[state.benchmark].xirr : 0));
      bValue = isNow ? d.bench[state.benchmark].krw : d.bench[state.benchmark].krw * Math.pow(1 + bRate, yrs);
      const futureYear = TM_START_YEAR + Math.round(pos);
      sub = isNow ? "지금 · " + d.today.slice(0, 4) + "년"
        : "+" + (Math.round(yrs * 10) / 10) + "년 뒤 · " + futureYear + "년";
    }

    const myStage = stageOf(myValue, d.th);
    const rvStage = stageOf(bValue, d.th);
    // 화면 통화 표시 — 과거를 볼 때는 그 날짜의 원/달러로 환산해
    // 그래프의 세로선 값과 정확히 같은 숫자가 되게 한다
    const fmt = (v) => moneyAt(v, isPast ? shownDate : null);
    // 진행률을 먼저 넣어야 단계가 바뀔 때 그 진행률에 맞는 그림(-1/-2/-3)이 골라진다
    if (SE && SE.setProgress) {
      SE.setProgress(sceneMine, progOf(myValue, d.th, myStage));
      SE.setProgress(sceneRival, progOf(bValue, d.th, rvStage));
    }
    setSceneStage(sceneMine, myStage);
    setSceneStage(sceneRival, rvStage);

    const mineName = stageName(myStage).ko;
    const rivalName = stageName(rvStage).ko;

    $("capMineName").textContent = mineName;
    $("capMineStage").textContent = myStage + "단계 · " + ROMAN[myStage - 1];
    $("capMineAmt").textContent = fmt(myValue);
    $("capRivalName").textContent = rivalName;
    $("capRivalStage").textContent = rvStage + "단계 · " + ROMAN[rvStage - 1];
    $("capRivalAmt").textContent = fmt(bValue);
    $("rivalWho").textContent = b.icon + " " + b.name + (isPast ? " (당시)" : (pos - nowPos > 0.05 ? " (미래)" : ""));

    const diff = myValue - bValue;
    const rel = bValue > 0 ? diff / bValue : 0;
    const myBadge = $("myBadge"), rvBadge = $("rivalBadge");
    if (Math.abs(rel) < 0.004) {
      myBadge.textContent = "TIE"; myBadge.className = "badge tie";
      rvBadge.textContent = "TIE"; rvBadge.className = "badge tie";
    } else if (diff > 0) {
      myBadge.textContent = "WINNER"; myBadge.className = "badge win";
      rvBadge.textContent = "CHASING"; rvBadge.className = "badge lose";
    } else {
      myBadge.textContent = "CHASING"; myBadge.className = "badge lose";
      rvBadge.textContent = "WINNER"; rvBadge.className = "badge win";
    }
    const gapStage = myStage - rvStage;
    $("vsGap").innerHTML = '<span class="gap-a">' + (diff >= 0 ? "+" : "−") + fmt(Math.abs(diff)) + "</span>" +
      (gapStage ? '<span class="gap-s">' + (gapStage > 0 ? "+" : "−") + Math.abs(gapStage) + "단계</span>" : "");

    const names = {};
    Object.keys(BENCH).forEach((k) => { names[k] = BENCH[k].name; });
    const whenLabel = isPast ? ymLabel(shownDate) + ", "
      : (pos - nowPos > 0.05 ? (TM_START_YEAR + Math.round(pos)) + "년, " : "지금 ");
    let vtext = whenLabel +
      "내 문명은 <b>" + mineName + "</b> · " + fmt(myValue) + ", " +
      names[state.benchmark] + " 문명은 <b>" + rivalName + "</b> · " + fmt(bValue) + ". " +
      (Math.abs(rel) < 0.004
        ? "두 문명이 같은 단계에서 <em>막상막하</em>입니다."
        : "내 문명이 <b>" + fmt(Math.abs(diff)) + " " + (diff > 0 ? "앞서" : "뒤져") + "</b> 있습니다.");
    if (!isPast && pos - nowPos < 0.05) {
      let bestKey = null, bestVal = -Infinity;
      IDX.concat(["TGT"]).forEach(function (k) {
        if (!d.bench[k] || !isFinite(d.bench[k].krw)) return;
        if (d.bench[k].krw > bestVal) { bestVal = d.bench[k].krw; bestKey = k; }
      });
      if (bestKey) vtext += " 네 비교 중 가장 큰 문명은 <em>" + names[bestKey] + "(" + fmt(bestVal) + ")</em>입니다.";
    }
    $("verdict").innerHTML = vtext;

    /* 헤드 · 패널 */
    $("tmYear").textContent = sub;
    $("tmInvYear").textContent = "(2021년~ " + Math.round(pos) + "년차)";
    $("tmMine").textContent = fmt(myValue);
    $("tmMineStage").textContent = myStage + "단계";
    $("tmMineLabel").textContent = isPast ? "내 계좌 (그날)" : "내 문명";
    $("tmRival").textContent = fmt(bValue);
    $("tmRivalStage").textContent = rvStage + "단계";
    $("tmRivalLabel").textContent = b.name + (isPast ? " (그날)" : (pos - nowPos > 0.05 ? " (미래)" : ""));

    if (isPast) {
      const fxd = histAt("FX", shownDate);
      const cum = histAt("CUM", shownDate);
      $("tmNote").textContent = ymLabel(shownDate) + " · " + histSourceLabel() + "과 그날 종가로 계산한 계좌 평가액 " +
        fmt(myValue) + " (원/달러 " + nf(Math.round(fxd)) + "원 · 그때까지 순입금 " + fmt(cum) + ")";
    } else {
      const yrs = Math.max(0, pos - nowPos);
      const futureYear = TM_START_YEAR + Math.round(pos);
      $("tmNote").textContent = yrs < 0.05
        ? "슬라이더를 왼쪽으로 밀면 2021년부터 지금까지 실제 계좌 기록이, 오른쪽으로 밀면 " +
          (state.tmMode === "target" ? "목표 연이율 " + (state.targetRate * 100).toFixed(1) + "%" : "실현 수익률 " + (myRate * 100).toFixed(1) + "%") +
          " 복리로 자라는 미래가 보입니다."
        : "내 문명 연 " + (myRate * 100).toFixed(1) + "% · " + b.name + " 연 " + (bRate * 100).toFixed(1) +
          "% 가정 · 2026년 → " + futureYear + "년 (" + (Math.round(yrs * 10) / 10) + "년 후)";
    }

    const modeEl = $("tmMode");
    if (modeEl) {
      modeEl.style.opacity = isPast ? "0.35" : "";
      modeEl.style.pointerEvents = isPast ? "none" : "";
    }

    /* 그날의 지수 레벨 */
    const idxHost = $("tmIdx");
    if (idxHost) {
      if (isPast) {
        const lv = [];
        [["DJI", "다우"], ["SPX", "S&P 500"], ["NDX", "나스닥100"], ["KOSPI", "코스피"],
          ["N225", "닛케이"], ["SSE", "상해"], ["DAX", "DAX"]].forEach(function (pair) {
          const v = priceAt(pair[0], shownDate);
          if (isFinite(v)) lv.push("<span>" + pair[1] + "<b>" + nf(Math.round(v)) + "</b></span>");
        });
        idxHost.innerHTML = lv.join("");
        idxHost.style.display = "";
      } else {
        idxHost.innerHTML = "";
        idxHost.style.display = "none";
      }
    }

    /* 그래프도 같은 위치를 가리킨다 */
    if (CHART.dirty) { chartBuild(); CHART.dirty = false; }
    drawChart();
  }

  /* 그래프에 켠 지수 — 저장값을 IDX 순서로 정리하고, 시세가 없는 것은 빼다 */
  function chartOnList() {
    const on = Array.isArray(state.chartOn) ? state.chartOn : CHART_ON_DEFAULT;
    return IDX.filter((k) => on.indexOf(k) >= 0 && seriesOf(k));
  }

  function renderStrip(d) {
    const host = $("strip");
    const usdView = state.ccy === "USD";
    const retUsd = (o) => (isFinite(o.retUsd) ? o.retUsd : o.ret);
    const rows = [
      { key: "ME", name: "내 자산", icon: "👑", krw: state.currentValue, ret: usdView ? d.myRetUsd : d.myRet, stage: d.myStage, note: "지금" },
    ];
    chartOnList().forEach(function (k) {
      if (!d.bench[k]) return;
      rows.push({ key: k, name: BENCH[k].name, icon: BENCH[k].icon, krw: d.bench[k].krw,
        ret: usdView ? retUsd(d.bench[k]) : d.bench[k].ret, note: BENCH[k].note });
    });
    rows.push({ key: "TGT", name: "목표 연이율", icon: "🎯", krw: d.bench.TGT.krw,
      ret: usdView ? retUsd(d.bench.TGT) : d.bench.TGT.ret, note: (state.targetRate * 100).toFixed(0) + "% 복리" });
    const best = Math.max.apply(null, rows.map((r) => (isFinite(r.krw) ? r.krw : -Infinity)));
    host.classList.toggle("many", rows.length > 5);
    host.innerHTML = rows.map((r) => {
      const stage = stageOf(r.krw, d.th);
      const on = (r.key === "ME") || (r.key === state.benchmark);
      return '<div class="strip-card ' + (r.key === "ME" ? "now" : "") + (on ? " on" : "") + '" data-b="' + r.key + '">' +
        '<div class="nm"><span>' + r.icon + " " + r.name + '</span><em>' + r.note + '</em></div>' +
        '<div class="val">' + money(r.krw) + '</div>' +
        '<div class="row"><span class="' + (r.ret >= 0 ? "pos" : "neg") + '">' + pct(r.ret) + '</span>' +
        '<span class="stg">' + (isFinite(r.krw) ? stage + '단계 ' + stageName(stage).ko : '시세 없음') + '</span>' +
        (r.krw >= best ? '<span class="lead">👑 LEAD</span>' : '') +
        '</div></div>';
    }).join("");
    Array.prototype.forEach.call(host.querySelectorAll(".strip-card"), (el) => {
      el.addEventListener("click", () => {
        const b = el.getAttribute("data-b");
        if (b && b !== "ME") { setBenchmark(b); }
      });
    });
  }

  /* =======================================================================
     🥋 월가 거장 수익률 도장 깨기
     · 거장들의 공개된 연환산 수익률을 오름차순으로 늘어놓고,
       내 계좌의 연복리(XIRR)를 같은 자로 비교한다.
     · ₩ 원화 보기 = 원화 XIRR, $ 달러 보기 = 달러 XIRR (통화 전환하면 함께 바뀐다)
     ======================================================================= */
  /* mk — 공개시장(pub: 공모펀드·상장주식) / 사모·헤지·퀀트(priv: 문턱이 있는 비공개 전략) */
  const GURUS = [
    { n: "레이 달리오", f: "Bridgewater · 1991~2022", r: 11.4, mk: "priv" },
    { n: "존 케인스", f: "King's College · 1928~1945", r: 13.2, mk: "pub" },
    { n: "존 네프", f: "Vanguard Windsor · 1964~1995", r: 13.7, mk: "pub" },
    { n: "존 템플턴", f: "Templeton Growth · 1954~1992", r: 14.5, mk: "pub" },
    { n: "월터 슐로스", f: "Walter Schloss · 47년 순수익률", r: 15.3, mk: "pub" },
    { n: "빌 애크먼", f: "Pershing Square · 2004~2025", r: 15.9, mk: "priv" },
    { n: "빌 밀러", f: "Legg Mason Value · 1991~2005", r: 16.4, mk: "pub" },
    { n: "세스 클라만", f: "Baupost · 30년+", r: 17.0, mk: "priv" },
    { n: "하워드 막스", f: "Oaktree 부실채권 · 22년", r: 19.0, mk: "priv" },
    { n: "워런 버핏", f: "Berkshire · 1965~2025", r: 19.7, mk: "pub" },
    { n: "찰리 멍거", f: "Wheeler, Munger · 1962~1975", r: 19.8, mk: "pub" },
    { n: "벤저민 그레이엄", f: "Graham-Newman · 1936~1956", r: 20.0, mk: "pub" },
    { n: "조엘 그린블라트", f: "마법공식 · 1988~2009", r: 23.8, mk: "pub" },
    { n: "마이클 버리", f: "Scion Capital · 2000~2008", r: 24.8, mk: "priv" },
    { n: "데이비드 테퍼", f: "Appaloosa · 1993~2025", r: 25.0, mk: "priv" },
    { n: "조지 소로스", f: "Quantum Fund · 1969~2002", r: 28.6, mk: "priv" },
    { n: "피터 린치", f: "Magellan Fund · 1977~1990", r: 29.2, mk: "pub" },
    { n: "스탠리 드러켄밀러", f: "Duquesne · 1981~2010", r: 30.0, mk: "priv" },
    { n: "짐 사이먼스", f: "Medallion Fund · 1988~2018", r: 40.0, mk: "priv" },
  ];
  const MK_LABEL = { pub: "공개시장", priv: "사모·헤지" };

  // 지금 보기(통화)의 내 연복리를 %로 돌려준다
  function dojoMine(d) {
    const r = (state.ccy === "USD" && isFinite(d.myXirrUsd)) ? d.myXirrUsd : d.myXirr;
    return isFinite(r) ? r * 100 : 0;
  }

  function dojoInfo(d) {
    const my = dojoMine(d);
    let beaten = 0;
    GURUS.forEach((g) => { if (my > g.r + 1e-9) beaten += 1; });
    const next = GURUS.find((g) => g.r > my + 1e-9) || null;
    const pub = GURUS.filter((g) => g.mk === "pub").length;
    return { my, beaten, next, total: GURUS.length, pub: pub, priv: GURUS.length - pub, ccy: state.ccy };
  }

  function renderDojo(d) {
    const list = $("djList");
    if (!list) return;
    const info = dojoInfo(d);
    const my = info.my, next = info.next;
    const usd = state.ccy === "USD";
    const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

    const badge = $("djBadge");
    badge.textContent = info.beaten + " / " + info.total + "명 격파";
    badge.classList.toggle("full", info.beaten >= info.total);

    $("djBasis").textContent = (usd ? "$ 달러" : "₩ 원화") + " · 내 연복리 " + f1(my) + "%";

    // 범례 인원수 — 목록(GURUS)에서 바로 센다
    const pubN = $("djPubN"), privN = $("djPrivN");
    if (pubN) pubN.textContent = info.pub;
    if (privN) privN.textContent = info.priv;

    const nextEl = $("djNext");
    if (next) {
      nextEl.innerHTML = (info.beaten ? "🔥 다음 관문" : "🔥 첫 관문") + " · " + next.n + " " +
        f1(next.r) + "% — <b>" + f1(next.r - my) + "%p</b> 남음";
    } else {
      nextEl.innerHTML = "<em>🏆 전원 격파!</em> 거장 " + info.total + "명을 모두 넘었습니다";
    }

    const bar = $("djBar");
    bar.innerHTML = GURUS.map((g, i) =>
      '<i class="' + (i < info.beaten ? "on" : (g === next ? "next" : "")) + '"></i>').join("");
    bar.setAttribute("aria-label", "거장 " + info.total + "명 중 " + info.beaten + "명 격파" +
      (next ? ", 다음 관문 " + next.n : ""));

    const rows = [];
    // 도장 순서: 격파한 거장들 → 내 자리 → 다음 관문 이하 거장들
    const entries = GURUS.map((g, i) => ({ g: g, i: i }));
    entries.splice(info.beaten, 0, { me: true });
    entries.forEach((e, k) => {
      const order = (k + 1 < 10 ? "0" : "") + (k + 1);
      if (e.me) {
        rows.push(
          '<div class="dj-row me">' +
          '<span class="dj-no">' + order + '</span>' +
          '<span class="dj-who"><b class="dj-name">👑 나의 연복리</b>' +
          '<em class="dj-fund">지금 · ' + (usd ? "$ 달러" : "₩ 원화") + ' 기준</em></span>' +
          '<span class="dj-rate">' + f1(my) + '%</span>' +
          '<span class="dj-st">내 위치</span>' +
          '</div>');
        return;
      }
      const g = e.g;
      const beat = e.i < info.beaten;
      const isNext = g === next;
      const diff = Math.abs(g.r - my);
      rows.push(
        '<div class="dj-row mk-' + g.mk + ' ' + (beat ? "beat" : (isNext ? "next" : "wait")) + '">' +
        '<span class="dj-no">' + order + '</span>' +
        '<span class="dj-who"><b class="dj-name">' + g.n + '</b>' +
        '<em class="dj-tag ' + g.mk + '">' + (MK_LABEL[g.mk] || "") + '</em>' +
        '<em class="dj-fund">' + g.f + '</em></span>' +
        '<span class="dj-rate">' + f1(g.r) + '%</span>' +
        '<span class="dj-st">' + (beat ? "✅ 격파 <b>+" : (isNext ? "🔥 다음 <b>−" : "대기 <b>−")) +
          f1(diff) + '%p</b></span>' +
        '</div>');
    });
    list.innerHTML = rows.join("");
  }

  /* =======================================================================
     자산·지수 흐름 그래프 — 2021년 투자 시작 → 지금(저장한 날짜까지)
     내 자산은 금빛, 비교 지수는 지수별 색의 가는 선
     · 칩으로 비교할 지수를 자유롭게 켜고 끈다(개수 제한 없음)
     · S&P 500 고점 대비 하락률로 조정/약세/침체기를 배경 음영으로 깐다
     ======================================================================= */
  const CHART = { data: null, dirty: true, leg: [], canvas: null };

  function ymdToMs(ymd) {
    const t = String(ymd);
    return Date.UTC(Number(t.slice(0, 4)), Number(t.slice(4, 6)) - 1, Number(t.slice(6, 8)));
  }
  function niceMax(v) {
    if (!(v > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * p;
  }
  function axisMoney(v) {
    if (!isFinite(v)) return "";
    if (state.ccy === "USD") {
      if (Math.abs(v) >= 1e6) return "$" + (v / 1e6).toFixed(1) + "M";
      if (Math.abs(v) >= 1e3) return "$" + Math.round(v / 1e3) + "k";
      return "$" + Math.round(v);
    }
    if (Math.abs(v) >= 1e8) {
      const e = v / 1e8;
      return (e >= 10 ? Math.round(e) : e.toFixed(1)) + "억";
    }
    if (Math.abs(v) >= 1e4) return Math.round(v / 1e4) + "만";
    return nf(Math.round(v));
  }
  function chartValText(v) {
    return state.ccy === "USD" ? usdText(v) : wonText(v);
  }
  function chartValAt(pts, ms) {
    if (!pts.length) return NaN;
    if (ms <= pts[0][0]) return pts[0][1];
    if (ms >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    let lo = 0, hi = pts.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid][0] <= ms) lo = mid + 1; else hi = mid - 1;
    }
    return pts[Math.max(0, hi)][1];
  }

  /* ---------- 지수 선택 칩 ---------- */
  function renderPicks() {
    const host = $("chPicks");
    if (!host) return;
    const on = chartOnList();
    let html = '<span class="pch on fixed"><i style="background:#ffe082"></i>내 자산</span>';
    html += IDX.map(function (k) {
      if (!seriesOf(k)) return "";
      const isOn = on.indexOf(k) >= 0;
      return '<button type="button" class="pch' + (isOn ? " on" : "") + '" data-k="' + k +
        '" aria-pressed="' + isOn + '" aria-label="' + BENCH[k].name + ' 그래프에 비교"><i style="background:' + BENCH[k].color + '"></i>' +
        (BENCH[k].short || BENCH[k].name) + '</button>';
    }).join("");
    host.innerHTML = html;
    Array.prototype.forEach.call(host.querySelectorAll("button.pch"), function (b) {
      b.addEventListener("click", function () { toggleChartIdx(b.getAttribute("data-k")); });
    });
  }

  function toggleChartIdx(k) {
    if (IDX.indexOf(k) < 0) return;
    const on = chartOnList();
    const i = on.indexOf(k);
    if (i >= 0) on.splice(i, 1); else on.push(k);
    state.chartOn = IDX.filter(function (x) { return on.indexOf(x) >= 0; });
    saveState();
    chartBuild();
    drawChart();
  }

  /* ---------- 침체·조정기 음영 ----------
     S&P 500 이 직전 고점에서 얼마나 빠졌는지로 구간을 나눈다.
       -10~-20% 조정(1) · -20~-30% 약세(2) · -30% 이하 침체(3) */
  function drawdownBands() {
    const s = seriesOf("SPX");
    if (!s || !s.dates || s.dates.length < 30) return [];
    const dts = s.dates, cl = s.close, n = dts.length;
    // 5거래일 평균 — 종가의 하루짜리 요동을 걷어낸다
    const sm = new Array(n);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const c = Number(cl[i]);
      acc += (isFinite(c) && c > 0) ? c : 0;
      if (i >= 5) {
        const old = Number(cl[i - 5]);
        acc -= (isFinite(old) && old > 0) ? old : 0;
      }
      sm[i] = acc / Math.min(5, i + 1);
    }
    const cls = new Array(n).fill(0);
    let peak = 0;
    for (let i = 0; i < n; i++) {
      const c = sm[i];
      if (!(c > 0)) continue;
      if (c > peak) peak = c;
      const dd = peak > 0 ? c / peak - 1 : 0;
      cls[i] = dd <= -0.30 ? 3 : dd <= -0.20 ? 2 : dd <= -0.10 ? 1 : 0;
    }
    // 열거래일도 못 가는 단계 변화는 앞 단계에 묻는다 — 음영이 바코드처럼 보이지 않게
    const MINRUN = 10;
    for (let pass = 0; pass < 8; pass++) {
      let changed = false;
      let i2 = 0;
      while (i2 < n) {
        let j2 = i2;
        while (j2 + 1 < n && cls[j2 + 1] === cls[i2]) j2++;
        if (j2 - i2 + 1 < MINRUN) {
          const prev = i2 > 0 ? cls[i2 - 1] : null;
          const next = j2 + 1 < n ? cls[j2 + 1] : null;
          const to = (prev !== null) ? prev : next;
          if (to !== null && to !== cls[i2]) {
            for (let k = i2; k <= j2; k++) cls[k] = to;
            changed = true;
          }
        }
        i2 = j2 + 1;
      }
      if (!changed) break;
    }
    const out = [];
    let i = 0;
    while (i < n) {
      if (cls[i] === 0) { i++; continue; }
      let j = i;
      while (j + 1 < n && cls[j + 1] > 0) j++;
      // 닷새도 못 가는 스침은 음영으로 남기지 않는다(화면만 어수선해진다)
      if (j - i + 1 >= 5) {
        let a = i;
        while (a <= j) {
          let b = a;
          while (b + 1 <= j && cls[b + 1] === cls[a]) b++;
          const nextIdx = Math.min(n - 1, b + 1);
          out.push({
            t0: Date.parse(dts[a] + "T00:00:00Z"),
            t1: Date.parse(dts[nextIdx] + "T00:00:00Z") + (b + 1 > n - 1 ? 864e5 : 0),
            lvl: cls[a],
          });
          a = b + 1;
        }
      }
      i = j + 1;
    }
    return out;
  }

  function chartBuild() {
    const host = $("chLegend");
    const s = HIST && HIST.series;
    renderPicks();
    if (!s || !s.ACCT || !s.ACCT.v.length) { CHART.data = null; return; }
    // 원화 보기는 그대로, 달러 보기는 그 날짜의 원/달러로 환산한다.
    // 모든 지수를 같은 기준(원 또는 달러)으로 놓아야 서로 어긋나지 않는다.
    const usd = state.ccy === "USD";
    const acct = s.ACCT.v;
    const defs = [{ key: "ACCT", name: "내 자산", color: "#ffe082", width: 0.85, mine: true }];
    chartOnList().forEach(function (k) {
      defs.push({ key: k, name: BENCH[k].name, color: BENCH[k].color, width: 0.85 });
    });
    let x0 = Infinity, x1 = -Infinity, yMax = 0;
    const ser = defs.map(function (def) {
      const pts = [];
      for (let i = 0; i < acct.length; i++) {
        const t = ymdToMs(acct[i][0]);
        const ds = isoOf(acct[i][0]);
        let v;
        if (def.mine) {
          const raw = Number(acct[i][1]);
          v = usd ? raw / (fxAt(ds) > 0 ? fxAt(ds) : 1) : raw;
        } else {
          // 지수는 그 지수의 통화로 매겨진 값 — 입출금대로 샀다고 보고 원화로 평가한 뒤,
          // 달러 보기에서는 그 날짜의 환율로 나눈다(원화 보기와 같은 자산을 다르게 보는 것뿐)
          const raw = idxValueKrw(def.key, ds);
          v = usd ? raw / (fxAt(ds) > 0 ? fxAt(ds) : 1) : raw;
        }
        if (!isFinite(t) || !isFinite(v)) continue;
        if (t < x0) x0 = t;
        if (t > x1) x1 = t;
        if (v > yMax) yMax = v;
        pts.push([t, v]);
      }
      return { key: def.key, name: def.name, color: def.color, width: def.width, mine: !!def.mine, pts: pts };
    });
    if (!isFinite(x0) || !isFinite(x1) || !ser[0].pts.length) { CHART.data = null; return; }
    CHART.data = { ser: ser, x0: x0, x1: x1, yMax: niceMax(yMax * 1.06) || 1, usd: usd, dd: drawdownBands() };
    if (host) {
      host.innerHTML = ser.map(function (s2, i) {
        return '<div class="ch-item' + (s2.mine ? " mine" : "") + '">' +
          '<i style="background:' + s2.color + '"></i><span>' + s2.name + '</span><b data-i="' + i + '">—</b></div>';
      }).join("");
      CHART.leg = Array.prototype.map.call(host.querySelectorAll(".ch-item b"), function (b) { return b; });
    }
    if ($("chRange")) {
      const endYmd = acct[acct.length - 1][0];
      $("chRange").textContent = "2021년 투자 시작 → " + ymLabel(isoOf(endYmd));
    }
  }

  /* 지금 보고 있는 날짜(타임머신 위치) — 그래프 세로선이 이 날짜를 가리킨다 */
  function cursorInfo() {
    const d = derived;
    const nowPos = Number(d.nowPos) || 0;
    const pos = Math.max(0, Math.min(TM_YEARS, Number(state.tmPos == null ? nowPos : state.tmPos)));
    const isPast = pos < nowPos - 0.05;
    const date = isPast ? histDate(dateAtPos(pos)) : (HIST && HIST.end ? HIST.end : d.today);
    return { pos: pos, nowPos: nowPos, isPast: isPast, date: date };
  }

  function drawChart() {
    const el = $("cvChart");
    if (!el) return;
    const wrap = el.parentNode;
    const w = wrap ? wrap.clientWidth : 0;
    const h = wrap ? wrap.clientHeight : 0;
    if (!w || !h) return;
    /* 폰의 3배 화면에서도 선이 또렷하게 — 2배까지만 쓰면 확대되어 흐려진다 */
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const D = CHART.data;
    if (!D) return;

    const padL = w < 520 ? 44 : 58, padR = 12, padT = 14, padB = 22;
    const pw = Math.max(10, w - padL - padR);
    const ph = Math.max(10, h - padT - padB);
    const X = function (t) { return padL + ((t - D.x0) / (D.x1 - D.x0 || 1)) * pw; };
    const Y = function (v) { return padT + ph - (Math.max(0, Math.min(D.yMax, v)) / (D.yMax || 1)) * ph; };
    const info = cursorInfo();
    const cms = Math.max(D.x0, Math.min(D.x1, Date.parse(info.date + "T00:00:00Z")));
    const cx = X(cms);

    ctx.font = "10px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const v = (D.yMax * i) / 4;
      const y = Y(v);
      ctx.strokeStyle = i === 0 ? "rgba(150,180,210,.26)" : "rgba(150,180,210,.10)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.stroke();
      ctx.fillStyle = "rgba(147,166,191,.85)";
      ctx.fillText(axisMoney(v), padL - 7, y);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const yA = new Date(D.x0).getUTCFullYear();
    const yB = new Date(D.x1).getUTCFullYear();
    for (let yv = yA; yv <= yB; yv++) {
      const t = Date.UTC(yv, 0, 1);
      if (t < D.x0 || t > D.x1) continue;
      const x = X(t);
      ctx.strokeStyle = "rgba(150,180,210,.07)";
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.stroke();
      ctx.fillStyle = "rgba(147,166,191,.7)";
      ctx.fillText(String(yv), x, padT + ph + 6);
    }

    /* 침체·조정기 음영 — 선보다 뒤에, 아주 엷게. 단계가 깊을수록 진해진다 */
    if (D.dd && D.dd.length) {
      const fill = { 1: "rgba(146,178,214,.16)", 2: "rgba(237,194,115,.24)", 3: "rgba(231,115,95,.34)" };
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, Math.max(0, cx - padL), ph);
      ctx.clip();
      for (let i = 0; i < D.dd.length; i++) {
        const b = D.dd[i];
        const bx0 = X(b.t0), bx1 = X(b.t1);
        if (bx1 < padL || bx0 > cx) continue;
        ctx.fillStyle = fill[b.lvl] || fill[1];
        ctx.fillRect(bx0, padT, Math.max(1, bx1 - bx0), ph);
      }
      ctx.restore();
    }

    /* 커서까지만 그린다 — 시뮬레이션 때 2021년부터 차오르는 효과 */
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT - 8, Math.max(0, cx - padL), ph + 16);
    ctx.clip();

    for (let i = 1; i < D.ser.length; i++) {
      const s2 = D.ser[i];
      if (s2.pts.length < 2) continue;
      ctx.beginPath();
      for (let j = 0; j < s2.pts.length; j++) {
        const x = X(s2.pts[j][0]), y = Y(s2.pts[j][1]);
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      /* 얇은 선은 반투명으로 두면 더 흐려 보인다 — 색을 꽉 채워 또렷하게 */
      ctx.globalAlpha = 1;
      ctx.strokeStyle = s2.color;
      ctx.lineWidth = s2.width;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
    }

    const mine = D.ser[0];
    if (mine.pts.length) {
      const grad = ctx.createLinearGradient(0, padT, 0, padT + ph);
      grad.addColorStop(0, "rgba(255,224,130,.26)");
      grad.addColorStop(0.55, "rgba(255,224,130,.09)");
      grad.addColorStop(1, "rgba(255,224,130,0)");
      ctx.beginPath();
      ctx.moveTo(X(mine.pts[0][0]), Y(0));
      for (let j = 0; j < mine.pts.length; j++) ctx.lineTo(X(mine.pts[j][0]), Y(mine.pts[j][1]));
      ctx.lineTo(X(mine.pts[mine.pts.length - 1][0]), Y(0));
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      for (let j = 0; j < mine.pts.length; j++) {
        const x = X(mine.pts[j][0]), y = Y(mine.pts[j][1]);
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      /* 넓게 번지던 금빛 번짐(글로우)은 끄고 선 자체를 또렷하게 */
      ctx.shadowBlur = 0;
      ctx.strokeStyle = mine.color;
      ctx.lineWidth = mine.width;
      ctx.stroke();
    }
    ctx.restore();

    /* 세로 시간 커서 · 지점 점 · 범례 값 */
    ctx.strokeStyle = "rgba(255,240,205,.5)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + ph); ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < D.ser.length; i++) {
      const s2 = D.ser[i];
      const v = chartValAt(s2.pts, cms);
      if (!isFinite(v)) { if (CHART.leg[i]) CHART.leg[i].textContent = "—"; continue; }
      const y = Y(v);
      ctx.beginPath();
      if (s2.mine) {
        ctx.fillStyle = "#fff0bf";
        ctx.shadowColor = "rgba(255,224,130,.85)";
        ctx.shadowBlur = 3;
        ctx.arc(cx, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = s2.color;
        ctx.arc(cx, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (CHART.leg[i]) CHART.leg[i].textContent = chartValText(v);
    }

    ctx.font = "10px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillStyle = "rgba(233,240,249,.92)";
    ctx.textBaseline = "top";
    const right = cx > padL + pw * 0.72;
    ctx.textAlign = right ? "right" : "left";
    ctx.fillText(ymLabel(info.date), cx + (right ? -6 : 6), padT - 12);

    if ($("chFoot")) {
      $("chFoot").textContent = (info.isPast ? "타임머신 위치" : "지금") + " · " + ymLabel(info.date) +
        " · 세로선은 타임머신과 함께 움직입니다.";
    }
  }

  /* =======================================================================
     시뮬레이션 — 2021년 투자 시작에서 지금까지 문명과 그래프를 함께 재생
     ======================================================================= */
  // 재생 시간 — 2021년 → 지금까지 약 60초, 2021년 → 2051년 목표까지 약 90초
  // (단계와 곡선이 천천히 차오르게)
  const SIM_DUR_MS = 60000;
  const SIM_FUTURE_DUR_MS = 90000;
  const SIM_BTN = {
    now: { el: "tmPlay", idle: "▶ 시뮬레이션", aria: "2021년 투자 시작부터 지금까지 문명과 그래프를 재생" },
    future: { el: "tmPlayFuture", idle: "▶ 미래까지", aria: "2021년 투자 시작부터 2051년 목표까지 문명과 그래프를 재생" },
  };
  // mode — 지금 재생/일시정지 중인 구간("now" 2021→지금, "future" 2021→2051)
  let sim = { on: false, paused: false, done: null, mode: "now", raf: 0, t0: 0, dur: SIM_DUR_MS, from: 0, to: 0, base: null, last: 0 };

  function simLabel() {
    Object.keys(SIM_BTN).forEach(function (mode) {
      const cfg = SIM_BTN[mode];
      const b = $(cfg.el);
      if (!b) return;
      const playing = sim.on && sim.mode === mode;
      const pausedHere = !sim.on && sim.paused && sim.mode === mode;
      const doneHere = !sim.on && !sim.paused && sim.done === mode;
      if (playing) { b.textContent = "⏸ 일시정지"; b.classList.add("on"); }
      else if (pausedHere) { b.textContent = "▶ 이어서"; b.classList.remove("on"); }
      else if (doneHere) { b.textContent = "▶ 다시 재생"; b.classList.remove("on"); }
      else { b.textContent = cfg.idle; b.classList.remove("on"); }
      b.setAttribute("aria-label", playing ? cfg.idle.replace("▶ ", "") + " 일시정지" : cfg.aria);
    });
  }
  function simStop(keepPause) {
    if (sim.raf) cancelAnimationFrame(sim.raf);
    sim.raf = 0;
    sim.on = false;
    sim.paused = !!keepPause;
    if (!keepPause) sim.done = null;   // 슬라이더를 만지거나 다른 모드로 갈아탈 때는 처음 상태로
    simLabel();
  }
  function simStart(mode, fromPos) {
    const d = compute();
    if (!HIST || !(d.nowPos > 0.05)) return;
    const to = mode === "future" ? TM_YEARS : d.nowPos;
    sim.base = d;
    sim.mode = mode === "future" ? "future" : "now";
    sim.to = to;
    sim.from = Math.max(0, Math.min(to, Number(fromPos) || 0));
    const remaining = Math.max(0.02, sim.to - sim.from);
    const full = sim.mode === "future" ? SIM_FUTURE_DUR_MS : SIM_DUR_MS;
    const span = sim.mode === "future" ? TM_YEARS : Math.max(to, 0.02);
    sim.dur = Math.max(1200, full * (remaining / span));
    sim.t0 = performance.now();
    sim.last = 0;
    sim.on = true;
    sim.paused = false;
    sim.done = null;
    state.tmPos = sim.from;
    const sEl = $("tmSlider");
    if (sEl) sEl.value = String(sim.from);
    renderArena(d);
    simLabel();
    sim.raf = requestAnimationFrame(simTick);
  }
  function simTick(now) {
    if (!sim.on) return;
    if (now - sim.last < 28) { sim.raf = requestAnimationFrame(simTick); return; }
    sim.last = now;
    const t = Math.min(1, (now - sim.t0) / sim.dur);
    const pos = sim.from + (sim.to - sim.from) * t;
    state.tmPos = pos;
    const sEl = $("tmSlider");
    if (sEl) sEl.value = String(pos);
    renderArena(sim.base);
    if (t >= 1) {
      sim.on = false;
      sim.raf = 0;
      sim.paused = false;
      sim.done = sim.mode;
      state.tmPos = sim.to;
      if (sEl) sEl.value = String(sim.to);
      renderArena(sim.base);
      simLabel();
      return;
    }
    sim.raf = requestAnimationFrame(simTick);
  }
  function simToggle(mode) {
    mode = mode === "future" ? "future" : "now";
    // 한쪽이 재생 중이면 먼저 멈춘다 — 다른 쪽을 누르면 새 모드로 처음부터
    if (sim.on) {
      if (sim.mode === mode) { simStop(true); return; }
      simStop(false);
      simStart(mode, 0);
      return;
    }
    const d = compute();
    const to = mode === "future" ? TM_YEARS : d.nowPos;
    const cur = Number(state.tmPos);
    if (sim.paused && sim.mode === mode && isFinite(cur) && cur > 0.02 && cur < to - 0.05) simStart(mode, cur);
    else simStart(mode, 0);
  }

  function setBenchmark(key) {
    state.benchmark = key;
    // 비교 대상을 골랐는데 그래프에 그 선이 없으면 답답하다 — 같이 켜 준다
    if (key !== "TGT" && IDX.indexOf(key) >= 0 && chartOnList().indexOf(key) < 0) {
      const on = chartOnList();
      on.push(key);
      state.chartOn = IDX.filter((x) => on.indexOf(x) >= 0);
    }
    saveState();
    Array.prototype.forEach.call($("benchTabs").children, (b) => {
      b.classList.toggle("on", b.getAttribute("data-b") === key);
    });
    renderAll();
  }

  function renderAll() {
    rebuildHistory();          // 내역·평가액·저장 기록이 바뀌면 그래프 계열도 같이 맞춘다
    const d = compute();
    renderHero(d);
    CHART.dirty = true;
    renderArena(d);
    renderStrip(d);
    renderDojo(d);
    window.__app = { state: d.state || state, derived: d };
  }

  /* ---------- 애니메이션 루프 ---------- */
  let running = true;
  let last = performance.now();
  const FRAME_MS = (window.innerWidth < 760) ? 30 : 16;
  function loop(now) {
    if (!running) return;
    if (!sceneMine || !sceneRival) return;
    const dt = now - last;
    if (dt > FRAME_MS) {
      try {
        SE.render(sceneMine, now);
        SE.render(sceneRival, now);
      } catch (e) {
        window.__errors.push("render: " + ((e && e.message) || e));
      }
      last = now;
    }
    requestAnimationFrame(loop);
  }

  /* ---------- 설정 ---------- */
  let draft = null;
  let draftIsReset = false;   // 「기본값 복원」을 누른 뒤 저장인지

  function parseNum(s) {
    if (typeof s === "number") return s;
    const v = String(s || "").replace(/[^0-9.\-]/g, "");
    return v ? Number(v) : 0;
  }
  function renderDepositRows() {
    const host = $("depositRows");
    host.innerHTML = draft.deposits.map((d, i) =>
      '<div class="dep-row" data-i="' + i + '">' +
      '<input type="date" class="dep-date" value="' + d.date + '" />' +
      '<input type="text" inputmode="numeric" class="dep-amt" value="' + nf(d.amount) + '" />' +
      '<button type="button" class="dep-del" title="삭제">✕</button>' +
      '</div>').join("");
    Array.prototype.forEach.call(host.querySelectorAll(".dep-del"), (btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.closest(".dep-row").getAttribute("data-i"));
        draft.deposits.splice(i, 1);
        if (!draft.deposits.length) draft.deposits.push({ date: "2021-01-01", amount: 100000000 });
        renderDepositRows();
      });
    });
    Array.prototype.forEach.call(host.querySelectorAll(".dep-date"), (inp) => {
      inp.addEventListener("change", () => { syncDraft(); });
    });
    Array.prototype.forEach.call(host.querySelectorAll(".dep-amt"), (inp) => {
      inp.addEventListener("input", () => {
        const neg = /^-/.test(inp.value.trim());   // 출금은 앞에 - 를 붙여 입력
        const v = inp.value.replace(/[^0-9]/g, "");
        inp.value = (neg ? "-" : "") + (v ? nf(Number(v)) : "");
        syncDraft(true);
      });
    });
    syncDraft();
  }
  function syncDraft(silent) {
    const rows = $("depositRows").querySelectorAll(".dep-row");
    draft.deposits = Array.prototype.map.call(rows, (row) => ({
      date: row.querySelector(".dep-date").value || "2021-01-01",
      amount: parseNum(row.querySelector(".dep-amt").value),
    }));
    const sum = draft.deposits.reduce((s, d) => s + d.amount, 0);
    $("depositSum").textContent = "합계 " + wonText(sum);
    if (!silent) { /* noop */ }
  }

  function openSettings() {
    draft = JSON.parse(JSON.stringify(state));
    draftIsReset = false;
    $("inValue").value = nf(draft.currentValue);
    if ($("inFxAvg")) $("inFxAvg").value = Number(draft.fxAvg) > 0 ? nf(Number(draft.fxAvg)) : "";
    $("inRate").value = (draft.targetRate * 100).toFixed(1);
    $("inGoalMode").value = draft.goalMode;
    $("inGoalAmount").value = nf(draft.goalAmount);
    $("inGoalMult").value = draft.goalMult;
    $("wrapGoalAmount").hidden = draft.goalMode !== "amount";
    $("wrapGoalMult").hidden = draft.goalMode !== "mult";
    $("csvMsg").textContent = "";
    $("inRecDate").value = todayIso();
    $("inRecValue").value = "";
    $("recMsg").textContent = "날짜를 고르고 그날의 평가액을 넣으면 그래프에 기록됩니다.";
    USER_PTS = userPointList();
    renderRecList();
    renderDepositRows();
    $("dlgSettings").showModal();
  }

  function applySettings() {
    syncDraft();
    // 출금(음수)은 그대로 둔다 — 0원·숫자 아님만 걸러낸다
    state.deposits = draft.deposits.filter((d) => isFinite(d.amount) && d.amount !== 0);
    if (!state.deposits.length) state.deposits = JSON.parse(JSON.stringify(DEFAULT_CASHFLOWS));
    state.depositsEdited = true;
    state.depositsVersion = FLOW_VERSION;
    state.currentValue = parseNum($("inValue").value) || DEFAULTS.currentValue;
    const rate = Number($("inRate").value);
    state.targetRate = isFinite(rate) ? Math.max(0, Math.min(2, rate / 100)) : DEFAULTS.targetRate;
    state.goalMode = $("inGoalMode").value;
    state.goalAmount = parseNum($("inGoalAmount").value) || DEFAULTS.goalAmount;
    state.goalMult = Number($("inGoalMult").value) || DEFAULTS.goalMult;
    // 환율 평단 — 비우거나 0이면 자동 계산값을 쓰도록 되돌린다
    const fxIn = parseNum($("inFxAvg") ? $("inFxAvg").value : "");
    state.fxAvg = fxIn > 0 ? fxIn : null;
    if (draftIsReset) {
      // 「기본값 복원」은 예시 데이터로 되돌리는 것이므로 저장된 실제 값도 함께 지운다
      state.appReturn = DEFAULTS.appReturn;
      state.fxAvg = null;
      try { localStorage.removeItem(HIST_KEY); } catch (e) { /* ignore */ }
    }
    saveState();
    compute();
    renderAll();
    renderCodex();
  }

  function parseCsv(text) {
    const out = [];
    const lines = text.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (!line.trim()) continue;
      var dateM = line.match(/(20\d{2})[.\-\/년\s]?\s*(\d{1,2})[.\-\/월\s]?\s*(\d{1,2})/);
      var nums = line.replace(/,/g, "").match(/-?\d{5,}/g);
      if (!dateM || !nums) continue;
      var amount = 0;
      nums.forEach(function (n) { var v = Number(n); if (v > amount) amount = v; });
      if (!amount) continue;
      var iso = dateM[1] + "-" + String(dateM[2]).padStart(2, "0") + "-" + String(dateM[3]).padStart(2, "0");
      out.push({ date: iso, amount: amount });
    }
    return out;
  }

  /* ---------- 도감 ---------- */
  let codexBuilt = false;
  let codexCcy = "";       // 도감에 그린 통화 — 달러/원화를 바꾸면 다시 그린다
  function buildCodex() {
    if (codexBuilt && codexCcy === state.ccy) return;
    const grid = $("codexGrid");
    const d = derived;
    const html = STAGES.map((s, i) => {
      const lo = d.th[i];
      const hi = i < 17 ? d.th[i + 1] : null;
      return '<article class="cx" data-stage="' + s.n + '">' +
        '<img data-stage="' + s.n + '" loading="lazy" decoding="async" alt="' + s.ko + ' 일러스트"' +
        ' src="' + stageThumb(s.n) + '" />' +
        '<div class="meta"><div class="n">STAGE ' + s.n + ' · ' + ROMAN[i] + '</div>' +
        '<div class="t">' + s.ko + '</div>' +
        '<div class="m">' + money(lo) + (hi ? " ~ " + money(hi) : " ~") + '</div>' +
        '<div class="m" style="color:#7f92ab">' + s.en + '</div></div></article>';
    }).join("");
    grid.innerHTML = html;
    codexBuilt = true;
    codexCcy = state.ccy;
  }

  function renderCodex() {
    buildCodex();
    const grid = $("codexGrid");
    const d = derived;
    $("codexBase").textContent = "원금 " + money(d.th[0]);
    $("codexGoal").textContent = "목표 " + money(d.goal);
    $("codexNow").textContent = d.myStage + "단계 " + stageName(d.myStage).ko;
    Array.prototype.forEach.call(grid.querySelectorAll(".cx"), (el) => {
      const isNow = Number(el.getAttribute("data-stage")) === d.myStage;
      el.classList.toggle("now", isNow);
      const tag = el.querySelector(".now-tag");
      if (isNow && !tag) {
        const sp = document.createElement("span");
        sp.className = "now-tag";
        sp.textContent = "지금";
        el.appendChild(sp);
      } else if (!isNow && tag) {
        tag.parentNode.removeChild(tag);
      }
    });
    // 썸네일 지연 로딩: loading="lazy" 로 충분하다(도감 스크롤 영역 안에서도 동작)
  }

  function stageThumb(n) {
    return (SE && SE.src) ? SE.src(n) : "assets/stages/stage-" + String(n).padStart(2, "0") + ".webp";
  }

  /* ---------- 초기화 ---------- */
  function bindUI() {
    Array.prototype.forEach.call($("benchTabs").children, (b) => {
      b.addEventListener("click", () => setBenchmark(b.getAttribute("data-b")));
    });
    $("ccyKRW").addEventListener("click", () => { state.ccy = "KRW"; saveState(); syncCcy(); renderAll(); });
    $("ccyUSD").addEventListener("click", () => { state.ccy = "USD"; saveState(); syncCcy(); renderAll(); });

    $("tmSlider").addEventListener("input", (e) => {
      // 슬라이더를 직접 만지면 시뮬레이션은 멈춘다
      if (sim.on || sim.paused) simStop(false);
      state.tmPos = Number(e.target.value);
      renderArena(compute());
    });
    $("tmPlay").addEventListener("click", () => simToggle("now"));
    if ($("tmPlayFuture")) $("tmPlayFuture").addEventListener("click", () => simToggle("future"));
    Array.prototype.forEach.call($("tmMode").children, (b) => {
      b.addEventListener("click", () => {
        state.tmMode = b.getAttribute("data-m");
        saveState();
        Array.prototype.forEach.call($("tmMode").children, (x) => x.classList.toggle("on", x === b));
        renderArena(compute());
      });
    });

    $("btnSettings").addEventListener("click", openSettings);
    $("btnRecSave").addEventListener("click", () => {
      const res = saveUserRecord($("inRecDate").value || todayIso(), parseNum($("inRecValue").value));
      $("recMsg").textContent = res.msg;
      if (res.ok) {
        $("inRecValue").value = "";
        if (draft) draft.currentValue = state.currentValue;
        $("inValue").value = nf(state.currentValue);
        renderRecList();
      }
    });
    $("inRecValue").addEventListener("input", () => {
      const v = $("inRecValue").value.replace(/[^0-9]/g, "");
      $("inRecValue").value = v ? nf(Number(v)) : "";
    });
    if ($("inFxAvg")) $("inFxAvg").addEventListener("input", () => {
      const v = $("inFxAvg").value.replace(/[^0-9]/g, "");
      $("inFxAvg").value = v ? nf(Number(v)) : "";
    });
    $("btnAddDeposit").addEventListener("click", () => {
      const lastD = draft.deposits[draft.deposits.length - 1];
      draft.deposits.push({ date: lastD ? lastD.date : "2021-01-01", amount: 0 });
      renderDepositRows();
    });
    $("inGoalMode").addEventListener("change", (e) => {
      $("wrapGoalAmount").hidden = e.target.value !== "amount";
      $("wrapGoalMult").hidden = e.target.value !== "mult";
    });
    function applyCsv(text, label) {
      const rows = parseCsv(text);
      if (!rows.length) { $("csvMsg").textContent = "읽을 수 있는 줄이 없습니다. 「2021-01-04,100000000」 형식으로 넣어 주세요."; return; }
      draft.deposits = rows;
      renderDepositRows();
      $("csvMsg").textContent = label + " · " + rows.length + "건을 읽었습니다. 저장을 누르면 반영됩니다.";
    }
    $("btnCsv").addEventListener("click", () => applyCsv($("csvBox").value, "붙여넣기"));
    $("csvFile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => applyCsv(String(rd.result || ""), f.name);
      rd.onerror = () => { $("csvMsg").textContent = "파일을 읽지 못했습니다."; };
      rd.readAsText(f, "utf-8");
    });
    $("btnReset").addEventListener("click", () => {
      draftIsReset = true;
      draft = JSON.parse(JSON.stringify(DEFAULTS));
      $("inValue").value = nf(draft.currentValue);
      if ($("inFxAvg")) $("inFxAvg").value = "";
      $("inRate").value = (draft.targetRate * 100).toFixed(1);
      $("inGoalMode").value = draft.goalMode;
      $("inGoalAmount").value = nf(draft.goalAmount);
      $("inGoalMult").value = draft.goalMult;
      $("wrapGoalAmount").hidden = false;
      $("wrapGoalMult").hidden = true;
      renderDepositRows();
    });
    $("btnSave").addEventListener("click", (e) => {
      e.preventDefault();
      applySettings();
      $("dlgSettings").close();
      // 저장된 계좌 기록까지 지운 초기화라면 화면을 새로 그린다
      if (draftIsReset) { draftIsReset = false; location.reload(); }
    });

    $("btnCodex").addEventListener("click", () => {
      $("dlgCodex").showModal();
      renderCodex();
    });
    $("btnCodexClose").addEventListener("click", () => $("dlgCodex").close());

    window.addEventListener("resize", () => {
      /* 장면 캔버스는 render에서 자동 조정, 그래프는 다시 그린다 */
      if (HIST) { chartBuild(); drawChart(); }
    });
  }

  function syncCcy() {
    $("ccyKRW").classList.toggle("on", state.ccy === "KRW");
    $("ccyUSD").classList.toggle("on", state.ccy === "USD");
  }

  function setSliderToNow() {
    const d = compute();
    const nowPos = d.nowPos;
    // 앱을 열면 언제나 '지금'에서 시작한다(위치는 저장하지 않는다)
    state.tmPos = Math.round(nowPos * 10) / 10;
    const el = $("tmSlider");
    if (el) el.value = String(state.tmPos);
    const mark = $("tmNowMark");
    if (mark) mark.style.left = ((nowPos / TM_YEARS) * 100).toFixed(2) + "%";
  }

  function start() {
    DATA = FALLBACK;
    $("footDate").textContent = DATA.last_trading_day;
    compute();
    // 캔버스 장면 (일러스트 디오라마)
    sceneMine = SE.createScene($("cvMine"), stageName(derived.myStage).n);
    sceneRival = SE.createScene($("cvRival"), 9);
    // 남은 단계 일러스트는 놀 때 미리 받아 둔다(타임머신 전환을 즉시)
    const idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1400); };
    idle(function () { if (SE.preloadAll) SE.preloadAll(); });
    bindUI();
    syncCcy();
    Array.prototype.forEach.call($("benchTabs").children, (b) => {
      b.classList.toggle("on", b.getAttribute("data-b") === state.benchmark);
    });
    setSliderToNow();
    Array.prototype.forEach.call($("tmMode").children, (b) => {
      b.classList.toggle("on", b.getAttribute("data-m") === state.tmMode);
    });
    renderAll();
    requestAnimationFrame(loop);

    // PWA 바로가기: ?codex=1 로 열면 도감을 바로 보여준다
    if (/[?&]codex=1/.test(location.search)) {
      setTimeout(() => { $("dlgCodex").showModal(); renderCodex(); }, 300);
    }

    // 내장 데이터(단일 파일 번들)가 있으면 먼저 사용
    if (window.__MARKET_DATA && window.__MARKET_DATA.series) {
      DATA = window.__MARKET_DATA;
      $("footDate").textContent = DATA.last_trading_day;
      dataNote = "내장 데이터";
      HIST = (window.__ACCT_DATA && window.__ACCT_DATA.series) ? window.__ACCT_DATA : HIST;
      HIST_BASE = HIST;
      rebuildHistory();
      setSliderToNow();
      renderAll();
      return;
    }

    // 실제 데이터 로드 (실패 시 폴백 유지) — 시세와 계좌 역사를 함께 받는다
    const loadMarket = fetch("data/market_history.json", { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((json) => {
        if (!json || !json.series || !json.series.SPX) throw new Error("bad payload");
        DATA = json;
        $("footDate").textContent = json.last_trading_day;
        dataNote = json.generated ? "번들 갱신 " + json.generated : "";
        console.info("[자산문명] market data loaded:", json.last_trading_day);
      })
      .catch((e) => {
        console.warn("[자산문명] 번들 데이터 로드 실패, 내장 스냅샷 사용:", e && e.message);
        dataNote = "내장 스냅샷";
      });

    const loadHist = (window.__ACCT_DATA && window.__ACCT_DATA.series)
      ? Promise.resolve(window.__ACCT_DATA)
      : fetch("data/account_history.json", { cache: "no-cache" })
        .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .catch((e) => {
          console.warn("[자산문명] 계좌 역사 로드 실패:", e && e.message);
          return null;
        });

    Promise.all([loadMarket, loadHist]).then((res) => {
      PUBLIC_HIST = (res[1] && res[1].series) ? res[1] : null;
      // 저장된 월별 기록 → (기본 예시 상태일 때만) 공개 예시 → 내 입출금 내역으로 계산
      // 순서로 고른다. 실제 숫자가 있는데 공개 예시가 섞이는 일이 없도록 한 곳(rebuildHistory)에서 정한다.
      rebuildHistory();
      console.info("[자산문명] 계좌 역사:", HIST ? (HIST.est ? "입출금 내역으로 계산" : (HIST.local ? "저장된 기록" : "공개 예시")) +
        " " + HIST.start + "~" + HIST.end : "없음");
      if (USER_PTS.length) console.info("[자산문명] 직접 저장한 기록:", USER_PTS.length, "건");
      setSliderToNow();
      renderAll();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  /* 검증용 훅(사용자 UI에는 영향 없음) */
  window.__test = {
    get state() { return state; },
    get derived() { return derived; },
    bench: (k) => setBenchmark(k),
    ccy: (c) => { state.ccy = c; saveState(); syncCcy(); renderAll(); },
    idx: (k) => toggleChartIdx(k),
    get chartOn() { return chartOnList(); },
    get bands() { return CHART.data ? CHART.data.dd : null; },
    years: (y) => { state.tmPos = Number(y); renderAll(); },
    pos: (y) => { state.tmPos = Number(y); renderAll(); },
    mode: (m) => { state.tmMode = m; saveState(); renderAll(); },
    value: (v) => { state.currentValue = Number(v); saveState(); renderAll(); },
    goal: (mode, v) => { state.goalMode = mode; if (mode === "mult") state.goalMult = Number(v); else state.goalAmount = Number(v); saveState(); renderAll(); },
    // 지금 그려지고 있는 그림(단계 + 변형 1/2/3) — 그림 변신 검증용
    get scene() {
      return sceneMine ? {
        stage: sceneMine.stage, variant: sceneMine.imgV, prog: sceneMine.progTarget,
        src: sceneMine.img && sceneMine.img.src
      } : null;
    },
    get hist() {
      return HIST ? { local: !!HIST.local, est: !!HIST.est, start: HIST.start, end: HIST.end,
        n: (HIST.series && HIST.series.ACCT && HIST.series.ACCT.v) ? HIST.series.ACCT.v.length : 0 } : null;
    },
    // 그래프 검증 — 계열별 점 수, 커서 날짜, 범례 값
    get chart() {
      if (!CHART.data) return null;
      const info = cursorInfo();
      return {
        series: CHART.data.ser.map(function (s) { return s.key + ":" + s.pts.length; }),
        cursor: info.date,
        legend: CHART.leg.map(function (b) { return b.textContent; }),
        w: $("cvChart") ? $("cvChart").width : 0,
        h: $("cvChart") ? $("cvChart").height : 0,
      };
    },
    sim: () => ({ on: sim.on, paused: sim.paused, done: sim.done, mode: sim.mode, from: sim.from, to: sim.to,
      pos: state.tmPos, nowPos: derived.nowPos,
      stage: sceneMine ? sceneMine.stage : null, rivalStage: sceneRival ? sceneRival.stage : null }),
    play: () => simToggle("now"),
    playFuture: () => simToggle("future"),
    record: (d, v) => saveUserRecord(d, v),
    delRecord: (d) => { deleteUserRecord(ymdOf(d)); if ($("recList")) renderRecList(); },
    get userPts() { return USER_PTS.slice(); },
    get store() {
      const o = readHistStore();
      return o ? { end: o.end, n: o.acct.length, user: (o.user || []).slice() } : null;
    },
    // 도장 깨기 검증 — 지금 보기 기준 내 연복리·격파 수·다음 관문
    get dojo() {
      const info = dojoInfo(derived);
      return {
        ccy: info.ccy, my: info.my, beaten: info.beaten, total: info.total,
        next: info.next ? { n: info.next.n, r: info.next.r } : null,
        rows: ($("djList") ? $("djList").children.length : 0),
        badge: $("djBadge") ? $("djBadge").textContent : "",
        basis: $("djBasis") ? $("djBasis").textContent : "",
        nextText: $("djNext") ? $("djNext").textContent : "",
      };
    },
    get rival() {
      return sceneRival ? {
        stage: sceneRival.stage, variant: sceneRival.imgV, prog: sceneRival.progTarget,
        src: sceneRival.img && sceneRival.img.src
      } : null;
    },
  };
})();
