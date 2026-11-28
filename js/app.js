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

  const BENCH = {
    DJI: { name: "다우지수", icon: "🏭", sym: "DJI" },
    SPX: { name: "S&P 500", icon: "📈", sym: "SPX" },
    NDX: { name: "나스닥 100", icon: "🚀", sym: "NDX" },
    TGT: { name: "목표 연이율", icon: "🎯", sym: null },
  };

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

  let state = loadState();
  let DATA = null;
  let dataNote = "";

  /* ---------- 데이터 폴백(번들 실패 대비) ---------- */
  const FALLBACK = {
    last_trading_day: "2026-11-27",
    series: {
      DJI: { dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [30606.48, 33061.57, 50774.94] },
      SPX: { dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [3756.07, 4221.02, 7297.49] },
      NDX: { dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [12888.28, 14441.51, 26726.39] },
      USDKRW: { dates: ["2021-01-01", "2023-06-01", "2026-11-27"], close: [1084.65, 1312.85, 1333.58] },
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
        ? null : Math.max(0, Math.min(25, Number(s.tmPos)));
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
  function money(vKrW) {
    return state.ccy === "USD" ? usdText(vKrW / derived.fxNow) : wonText(vKrW);
  }
  function pct(v, digits) {
    if (!isFinite(v)) return "—";
    const d = digits === undefined ? 1 : digits;
    return (v >= 0 ? "+" : "") + (v * 100).toFixed(d) + "%";
  }

  /* ---------- 가격 조회 ---------- */
  function seriesOf(sym) {
    const s = DATA.series[sym];
    return s ? s : FALLBACK.series[sym];
  }
  function priceAt(sym, dateStr) {
    const s = seriesOf(sym);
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
  const lastPrice = (sym) => { const s = seriesOf(sym); return s.close[s.close.length - 1]; };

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
    const today = DATA.last_trading_day;
    const fxNow = lastPrice("USDKRW");
    const principal = state.deposits.reduce((s, d) => s + d.amount, 0);
    const th = thresholdsFor(state.deposits, state);

    const myFlow = state.deposits.map((d) => ({ when: d.date, v: -d.amount }))
      .concat([{ when: today, v: state.currentValue }]);
    const myXirr = xirr(myFlow);

    const bench = {};
    for (const key of ["DJI", "SPX", "NDX"]) {
      let krw = 0, usd = 0;
      for (const d of state.deposits) {
        const f0 = priceAt("USDKRW", d.date);
        const p0 = priceAt(key, d.date);
        const sh = (d.amount / f0) / p0;
        krw += sh * lastPrice(key) * fxNow;
        usd += sh * lastPrice(key);
      }
      const flow = state.deposits.map((dd) => ({ when: dd.date, v: -dd.amount }))
        .concat([{ when: today, v: krw }]);
      bench[key] = {
        krw, usd,
        ret: principal > 0 ? krw / principal - 1 : 0,
        xirr: xirr(flow),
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
      xirr: state.targetRate,
      priceNow: 0, price0: 0,
    };

    derived = {
      today, fxNow, fxAvg, fxReal, fxUsd, principal, th,
      nowPos: HIST ? Math.max(0, Math.min(25, yearsBetween(HIST_START, HIST.end))) : 5.9,
      myStage: stageOf(state.currentValue, th),
      myXirr,
      myRet: principal > 0 ? state.currentValue / principal - 1 : 0,
      bench,
      goal: goalOf(state.deposits, state),
      usdNow: state.currentValue / fxNow,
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
    $("myRoman").textContent = ROMAN[d.myStage - 1];
    $("myStageName").textContent = st.ko;
    $("myAmount").textContent = money(state.currentValue);
    const rEl = $("myReturn");
    rEl.textContent = pct(d.myRet);
    rEl.className = "chip " + (d.myRet >= 0 ? "up" : "down");
    $("myPrincipal").textContent = wonText(d.principal);
    $("myCagr").textContent = isFinite(d.myXirr) ? "연 " + (d.myXirr * 100).toFixed(1) + "%" : "연 —";
    $("myFx").textContent = usdText(d.usdNow);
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
      ? "다음 단계 " + ROMAN[d.myStage] + " → " + stageName(d.myStage + 1).ko + "까지 " + wonText(Math.max(0, hi - state.currentValue))
      : "최종 단계 " + stageName(18).ko + " · 문명 완성";

    $("factDate").textContent = d.today.replace(/-/g, ".");
    $("factFx").textContent = d.fxNow.toFixed(2);
    $("factGoal").textContent = wonText(d.goal).replace("원", "");
    $("factPct").textContent = ((state.currentValue / d.goal) * 100).toFixed(1) + "%";
  }

  /* ---------- 실제 계좌 역사 (2021-01-01 ~ 2026-11-27) ---------- */
  const HIST_START = "2021-01-01";
  let HIST = null;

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
  /* #seed= 로 저장한 월별 계좌 평가액 + 공개 시세로 타임머신용 계열을 다시 만든다 */
  function readLocalHist() {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      return (o && Array.isArray(o.acct) && o.acct.length) ? o : null;
    } catch (e) { return null; }
  }

  function buildLocalHist(local) {
    const rows = local.acct;
    if (!rows.length || !DATA) return null;
    const deps = (state.deposits || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const keys = ["DJI", "SPX", "NDX"];
    const units = {};
    keys.forEach((k) => {
      let u = 0;
      for (const d of deps) {
        const f0 = priceAt("USDKRW", d.date), p0 = priceAt(k, d.date);
        if (f0 > 0 && p0 > 0) u += (Number(d.amount) / f0) / p0;
      }
      units[k] = u;
    });
    const ser = { ACCT: [], ACCTUSD: [], FX: [], CUM: [], DJI: [], SPX: [], NDX: [], TGT: [] };
    let cum = 0, ci = 0, lastDs = "";
    for (const row of rows) {
      const ymd = String(row[0]);
      const ds = ymd.slice(0, 4) + "-" + ymd.slice(4, 6) + "-" + ymd.slice(6, 8);
      lastDs = ds;
      while (ci < deps.length && deps[ci].date <= ds) { cum += Number(deps[ci].amount); ci++; }
      const f = priceAt("USDKRW", ds);
      ser.ACCT.push([row[0], row[1]]);
      ser.ACCTUSD.push([row[0], Math.round(row[1] / f)]);
      ser.FX.push([row[0], Math.round(f)]);
      ser.CUM.push([row[0], cum]);
      keys.forEach((k) => ser[k].push([row[0], Math.round(units[k] * priceAt(k, ds) * f)]));
      let t = 0;
      for (const d of deps) {
        if (d.date <= ds) t += Number(d.amount) * Math.pow(1 + state.targetRate, yearsBetween(d.date, ds));
      }
      ser.TGT.push([row[0], Math.round(t)]);
    }
    const label = { ACCT: "내 계좌(원)", ACCTUSD: "내 계좌(달러)", FX: "원/달러", CUM: "누적 순입금(원)",
      DJI: "다우지수", SPX: "S&P 500", NDX: "나스닥 100", TGT: "목표 연이율" };
    const out = { local: true, start: seedDate(0), end: lastDs, series: {} };
    Object.keys(ser).forEach((k) => { out.series[k] = { label: label[k], v: ser[k] }; });
    return out;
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
    const ms = Date.UTC(2021, 0, 1) + Math.round(pos * 365.2425) * 864e5;
    return new Date(ms).toISOString().slice(0, 10);
  }
  function ymLabel(ds) {
    const y = ds.slice(0, 4), m = Number(ds.slice(5, 7)), d = Number(ds.slice(8, 10));
    return y + "년 " + m + "월 " + d + "일";
  }

  function renderArena(d) {
    const b = BENCH[state.benchmark];
    const nowPos = d.nowPos;
    const pos = Math.max(0, Math.min(25, Number(state.tmPos == null ? nowPos : state.tmPos)));
    const isPast = pos < nowPos - 0.049;          // 슬라이더 0.1년(약 5주) 단위
    const myRate = state.tmMode === "target" ? state.targetRate : (isFinite(d.myXirr) ? d.myXirr : state.targetRate);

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
      myValue = state.currentValue * Math.pow(1 + myRate, yrs);
      bRate = state.benchmark === "TGT" ? state.targetRate
        : (isFinite(d.bench[state.benchmark].xirr) ? d.bench[state.benchmark].xirr : 0);
      bValue = d.bench[state.benchmark].krw * Math.pow(1 + bRate, yrs);
      const futureYear = 2021 + Math.round(pos);
      sub = yrs < 0.05 ? "지금 · " + d.today.slice(0, 4) + "년"
        : "+" + (Math.round(yrs * 10) / 10) + "년 뒤 · " + futureYear + "년";
    }

    const myStage = stageOf(myValue, d.th);
    const rvStage = stageOf(bValue, d.th);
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
    $("capMineAmt").textContent = money(myValue);
    $("capRivalName").textContent = rivalName;
    $("capRivalStage").textContent = rvStage + "단계 · " + ROMAN[rvStage - 1];
    $("capRivalAmt").textContent = money(bValue);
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
    $("vsGap").innerHTML = '<span class="gap-a">' + (diff >= 0 ? "+" : "−") + money(Math.abs(diff)) + "</span>" +
      (gapStage ? '<span class="gap-s">' + (gapStage > 0 ? "+" : "−") + Math.abs(gapStage) + "단계</span>" : "");

    const names = { DJI: "다우지수", SPX: "S&P 500", NDX: "나스닥 100", TGT: "목표 연이율" };
    const whenLabel = isPast ? ymLabel(shownDate) + ", "
      : (pos - nowPos > 0.05 ? (2021 + Math.round(pos)) + "년, " : "지금 ");
    let vtext = whenLabel +
      "내 문명은 <b>" + mineName + "</b> · " + money(myValue) + ", " +
      names[state.benchmark] + " 문명은 <b>" + rivalName + "</b> · " + money(bValue) + ". " +
      (Math.abs(rel) < 0.004
        ? "두 문명이 같은 단계에서 <em>막상막하</em>입니다."
        : "내 문명이 <b>" + money(Math.abs(diff)) + " " + (diff > 0 ? "앞서" : "뒤져") + "</b> 있습니다.");
    if (!isPast && pos - nowPos < 0.05) {
      let bestKey = null, bestVal = -Infinity;
      ["DJI", "SPX", "NDX", "TGT"].forEach(function (k) {
        if (d.bench[k].krw > bestVal) { bestVal = d.bench[k].krw; bestKey = k; }
      });
      if (bestKey) vtext += " 네 비교 중 가장 큰 문명은 <em>" + names[bestKey] + "(" + money(bestVal) + ")</em>입니다.";
    }
    $("verdict").innerHTML = vtext;

    /* 헤드 · 패널 */
    $("tmYear").textContent = sub;
    $("tmInvYear").textContent = "(2021년~ " + Math.round(pos) + "년차)";
    $("tmMine").textContent = money(myValue);
    $("tmMineStage").textContent = myStage + "단계";
    $("tmMineLabel").textContent = isPast ? "내 계좌 (그날)" : "내 문명";
    $("tmRival").textContent = money(bValue);
    $("tmRivalStage").textContent = rvStage + "단계";
    $("tmRivalLabel").textContent = b.name + (isPast ? " (그날)" : (pos - nowPos > 0.05 ? " (미래)" : ""));

    if (isPast) {
      const fxd = histAt("FX", shownDate);
      const cum = histAt("CUM", shownDate);
      $("tmNote").textContent = ymLabel(shownDate) + " · " + (HIST && HIST.local ? "저장된 계좌 기록" : "예시 계좌 기록") + "과 그날 종가로 계산한 계좌 평가액 " +
        money(myValue) + " (원/달러 " + nf(Math.round(fxd)) + "원 · 그때까지 순입금 " + wonText(cum) + ")";
    } else {
      const yrs = Math.max(0, pos - nowPos);
      const futureYear = 2021 + Math.round(pos);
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
        [["DJI", "다우"], ["SPX", "S&P 500"], ["NDX", "나스닥100"]].forEach(function (pair) {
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
  }

  function renderStrip(d) {
    const host = $("strip");
    const rows = [
      { key: "ME", name: "내 자산", icon: "👑", krw: state.currentValue, ret: d.myRet, stage: d.myStage, note: "지금" },
      { key: "DJI", name: "다우지수", icon: "🏭", krw: d.bench.DJI.krw, ret: d.bench.DJI.ret, note: "구성 30종목" },
      { key: "SPX", name: "S&P 500", icon: "📈", krw: d.bench.SPX.krw, ret: d.bench.SPX.ret, note: "미국 대형주" },
      { key: "NDX", name: "나스닥 100", icon: "🚀", krw: d.bench.NDX.krw, ret: d.bench.NDX.ret, note: "기술주 중심" },
      { key: "TGT", name: "목표 연이율", icon: "🎯", krw: d.bench.TGT.krw, ret: d.bench.TGT.ret, note: (state.targetRate * 100).toFixed(0) + "% 복리" },
    ];
    const best = Math.max.apply(null, rows.map((r) => r.krw));
    host.innerHTML = rows.map((r) => {
      const stage = stageOf(r.krw, d.th);
      const on = (r.key === "ME") || (r.key === state.benchmark);
      return '<div class="strip-card ' + (r.key === "ME" ? "now" : "") + (on ? " on" : "") + '" data-b="' + r.key + '">' +
        '<div class="nm"><span>' + r.icon + " " + r.name + '</span><em>' + r.note + '</em></div>' +
        '<div class="val">' + money(r.krw) + '</div>' +
        '<div class="row"><span class="' + (r.ret >= 0 ? "pos" : "neg") + '">' + pct(r.ret) + '</span>' +
        '<span class="stg">' + stage + '단계 ' + stageName(stage).ko + '</span>' +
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

  function setBenchmark(key) {
    state.benchmark = key;
    saveState();
    Array.prototype.forEach.call($("benchTabs").children, (b) => {
      b.classList.toggle("on", b.getAttribute("data-b") === key);
    });
    renderAll();
  }

  function renderAll() {
    const d = compute();
    renderHero(d);
    renderArena(d);
    renderStrip(d);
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
    $("inRate").value = (draft.targetRate * 100).toFixed(1);
    $("inGoalMode").value = draft.goalMode;
    $("inGoalAmount").value = nf(draft.goalAmount);
    $("inGoalMult").value = draft.goalMult;
    $("wrapGoalAmount").hidden = draft.goalMode !== "amount";
    $("wrapGoalMult").hidden = draft.goalMode !== "mult";
    $("csvMsg").textContent = "";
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
  function buildCodex() {
    if (codexBuilt) return;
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
        '<div class="m">' + wonText(lo) + (hi ? " ~ " + wonText(hi) : " ~") + '</div>' +
        '<div class="m" style="color:#7f92ab">' + s.en + '</div></div></article>';
    }).join("");
    grid.innerHTML = html;
    codexBuilt = true;
  }

  function renderCodex() {
    buildCodex();
    const grid = $("codexGrid");
    const d = derived;
    $("codexBase").textContent = "원금 " + wonText(d.th[0]);
    $("codexGoal").textContent = "목표 " + wonText(d.goal);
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
      state.tmPos = Number(e.target.value);
      renderArena(compute());
    });
    Array.prototype.forEach.call($("tmMode").children, (b) => {
      b.addEventListener("click", () => {
        state.tmMode = b.getAttribute("data-m");
        saveState();
        Array.prototype.forEach.call($("tmMode").children, (x) => x.classList.toggle("on", x === b));
        renderArena(compute());
      });
    });

    $("btnSettings").addEventListener("click", openSettings);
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

    window.addEventListener("resize", () => { /* 캔버스는 render에서 자동 조정 */ });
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
    if (mark) mark.style.left = ((nowPos / 25) * 100).toFixed(2) + "%";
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
      const local = readLocalHist();
      const built = local ? buildLocalHist(local) : null;
      if (built && built.series.ACCT && built.series.ACCT.v.length) {
        HIST = built;
        console.info("[자산문명] 저장된 계좌 기록 사용:", built.start, "~", built.end);
      } else if (res[1] && res[1].series) {
        HIST = res[1];
        console.info("[자산문명] 계좌 역사 로드:", HIST.start, "~", HIST.end);
      }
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
      return HIST ? { local: !!HIST.local, start: HIST.start, end: HIST.end,
        n: (HIST.series && HIST.series.ACCT && HIST.series.ACCT.v) ? HIST.series.ACCT.v.length : 0 } : null;
    },
    get rival() {
      return sceneRival ? {
        stage: sceneRival.stage, variant: sceneRival.imgV, prog: sceneRival.progTarget,
        src: sceneRival.img && sceneRival.img.src
      } : null;
    },
  };
})();
