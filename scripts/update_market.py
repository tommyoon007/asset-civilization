#!/usr/bin/env python3
"""data/market_history.json 갱신 — Yahoo Finance chart API에서 일별 종가를 받아 다시 씁니다.

사용: python3 scripts/update_market.py [출력경로]
표준 라이브러리만 사용합니다(urllib). 네트워크가 막히면 기존 파일을 그대로 둡니다.

수집 대상
  · 글로벌 주요 지수 — 다우(^DJI, USD), S&P 500(^GSPC, USD), 나스닥 100(^NDX, USD),
    코스피(^KS11, KRW), 코스닥(^KQ11, KRW), 닛케이 225(^N225, JPY),
    상해종합(000001.SS, CNY), 독일 DAX(^GDAXI, EUR)
  · 날짜별 환율 — 원/달러(KRW=X), 엔/달러(JPY=X), 위안/달러(CNY=X), 유로/달러(EURUSD=X)

각 계열은 {"label", "cur", "kind", "dates", "close"} 로 저장합니다.
  · cur  = 지수의 기준 통화(환율 계열은 견줄 통화)
  · kind = "index" 또는 "fx"
브라우저(app.js)는 이 cur 와 환율 계열로 모든 지수를 원화/달러 어느 쪽으로도
날짜별 환율 치환해 비교합니다.
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "data", "market_history.json")

START = datetime(2020, 1, 1, tzinfo=timezone.utc)

# (Yahoo 심볼, 키, 표기, 기준 통화, 종류, 소수 자릿수)
SERIES = [
    ("^DJI",     "DJI",    "다우지수",      "USD", "index", 2),
    ("^GSPC",    "SPX",    "S&P 500",     "USD", "index", 2),
    ("^NDX",     "NDX",    "나스닥 100",     "USD", "index", 2),
    ("^KS11",    "KOSPI",  "코스피",        "KRW", "index", 2),
    ("^KQ11",    "KOSDAQ", "코스닥",        "KRW", "index", 2),
    ("^N225",    "N225",   "닛케이 225",    "JPY", "index", 2),
    ("000001.SS", "SSE",   "상해종합",      "CNY", "index", 2),
    ("^GDAXI",   "DAX",    "독일 DAX",     "EUR", "index", 2),
    ("KRW=X",    "USDKRW", "원/달러",       "USD", "fx",    4),
    ("JPY=X",    "USDJPY", "엔/달러",       "USD", "fx",    4),
    ("CNY=X",    "USDCNY", "위안/달러",     "USD", "fx",    4),
    ("EURUSD=X", "EURUSD", "유로/달러",     "EUR", "fx",    4),
]


def fetch(sym):
    p1 = int(START.timestamp())
    p2 = int(datetime.now(timezone.utc).timestamp()) + 86400
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/"
           + urllib.parse.quote(sym)
           + f"?period1={p1}&period2={p2}&interval=1d&events=div%2Csplits")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (assetciv)"})
    with urllib.request.urlopen(req, timeout=45) as r:
        data = json.load(r)
    res = data["chart"]["result"][0]
    closes = res["indicators"]["quote"][0]["close"]
    out = {}
    for t, c in zip(res["timestamp"], closes):
        if c is None:
            continue
        # 하루 두 번(서머타임 경계 등) 같은 날짜가 오면 마지막 값을 남긴다
        d = datetime.fromtimestamp(t, tz=timezone.utc).strftime("%Y-%m-%d")
        out[d] = float(c)
    return out


def fetch_with_retry(sym, tries=3):
    last = None
    for i in range(tries):
        try:
            return fetch(sym)
        except Exception as e:          # noqa: BLE001 — 어떤 실패든 재시도 후 기존 값 유지
            last = e
            time.sleep(2 + i * 3)
    raise last


def load_old():
    try:
        with open(OUT, encoding="utf-8") as f:
            return (json.load(f) or {}).get("series") or {}
    except Exception:                   # noqa: BLE001 — 처음 만들거나 깨졌으면 빈 값에서 시작
        return {}


def main():
    old = load_old()
    series = {}
    failed = []
    for sym, key, label, cur, kind, nd in SERIES:
        try:
            rows = fetch_with_retry(sym)
        except Exception as e:          # noqa: BLE001
            failed.append(f"{key}({sym})")
            if key in old and old[key].get("dates"):
                series[key] = old[key]
                print(f"{key}: 수집 실패({e}) — 기존 {len(old[key]['dates'])}일 유지")
            else:
                print(f"{key}: 수집 실패({e}) — 건너뜀")
            continue
        dates = sorted(rows)
        series[key] = {
            "label": label,
            "cur": cur,
            "kind": kind,
            "dates": dates,
            "close": [round(rows[d], nd) for d in dates],
        }
        print(f"{key}: {len(dates)}일 · {dates[0]} ~ {dates[-1]}")
        time.sleep(1)

    if not series:
        print("수집한 계열이 없습니다 — 기존 파일을 그대로 둡니다.")
        return 1
    for key in ("DJI", "SPX", "NDX", "USDKRW"):
        if key not in series:
            print(f"필수 계열 {key} 이(가) 없습니다 — 기존 파일을 그대로 둡니다.")
            return 1

    # '오늘'은 지수(주식시장)의 마지막 거래일로 잡는다 — 환율은 주말에도 고시된다
    last = max(s["dates"][-1] for s in series.values() if s.get("kind") == "index")
    payload = {
        "source": ("Yahoo Finance chart API daily close — indices "
                   "^DJI, ^GSPC, ^NDX, ^KS11, ^KQ11, ^N225, 000001.SS, ^GDAXI · "
                   "fx KRW=X, JPY=X, CNY=X, EURUSD=X"),
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "last_trading_day": last,
        "series": series,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"), ensure_ascii=False)
    os.replace(tmp, OUT)
    print(f"wrote {OUT} ({os.path.getsize(OUT):,} bytes, last {last})")
    if failed:
        print("failed: " + ", ".join(failed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
