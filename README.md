# ClearScreen

ClearScreen is a stock screener that takes a plain English query and returns ranked matches from the S&P 500 with an AI explanation for each result. Instead of manually configuring filters in a UI, you describe what you're looking for — "oversold tech stocks with high volume breaking above the 50-day EMA" or "monthly dividend stocks yielding at least 6% with low volatility" — and the app figures out the rest. Claude parses the query into structured filters, the backend fetches real-time data and computes 15+ technical and fundamental indicators across 500+ stocks in parallel, scores each match, and generates a trader-style explanation of why each stock qualifies.

---

## Demo

**Query:** `"Show me oversold tech stocks with RSI under 40 and high volume"`

**What comes back:**

```
NVDA  $124.50   RSI 34   Vol 2.3x   ADX 29   Yield —     Score 91/100
RSI at 34 puts NVDA in oversold territory. Volume is running 2.3x the
20-day average, suggesting institutional accumulation. Price is holding
above the 200-day EMA at $118, keeping the longer-term trend intact.

AMD   $178.20   RSI 37   Vol 1.9x   ADX 24   Yield —     Score 84/100
...
```

**Query:** `"Monthly dividend stocks yielding at least 6%, low volatility, analyst buy rating"`

**What comes back:**

```
VZ    $42.10    RSI 48   Vol 1.2x   ADX 22   Yield 6.51%  Score 88/100
VZ pays monthly dividends at a 6.51% yield. Beta of 0.38 makes it one
of the least volatile names in the S&P 500. Analyst consensus is Buy
with a mean score of 2.1, reflecting confidence in its dividend stability.

T     $19.80    RSI 52   Vol 1.0x   ADX 19   Yield 6.20%  Score 81/100
...
```

Filters parsed from the query are shown as removable badge pills. Click any row to expand a full metrics card with a 6-month candlestick chart.

---

## How the Claude integration works

Every query hits Claude twice:

1. **Parse** — the query goes to Claude with a schema prompt. It returns a JSON object with only the fields the user actually mentioned (RSI range, EMA trend, sector, MACD state, dividend yield, beta, analyst rating, etc.). Vague language like "oversold" maps to `rsi: { max: 40 }`, "high volume" maps to `volume_ratio: { min: 1.5 }`, "breaking out" maps to `ema_trend: "above_50"` with positive momentum, "monthly dividend" maps to `dividend_frequency: "monthly"`, "yielding 6%" maps to `dividend_yield: { min: 6 }`, and "low volatility" maps to `beta: { max: 1.0 }`.

2. **Explain** — after screening, the top matches each get a separate Claude call with the stock's actual numbers injected. It returns a 2–3 sentence explanation written from the perspective of a trader talking to a beginner. These run concurrently (up to 5 at a time) to keep latency down.

---

## Tech stack

| | |
|---|---|
| Frontend | Next.js 14, Tailwind CSS |
| Backend | Python FastAPI |
| AI | Claude 3.5 Sonnet (Anthropic API) |
| Stock data | yfinance — free, 15-min delayed |
| Charts | TradingView Lightweight Charts |
| Auth | JWT + bcrypt, no third-party |
| DB | SQLite |

---

## Setup

**Prerequisites:** Python 3.11+, Node 18+, [Anthropic API key](https://console.anthropic.com)

```bash
git clone https://github.com/Tyler-Morton/ai-stock-screener.git
cd clearscreen
```

**Backend:**
```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env          # add ANTHROPIC_API_KEY and any JWT_SECRET
uvicorn main:app --reload        # runs on localhost:8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev                      # runs on localhost:3000
```

**Test it:**
```bash
curl -X POST http://localhost:8000/api/screen \
  -H "Content-Type: application/json" \
  -d '{"query": "oversold tech stocks with high volume"}'
```

---

## Environment variables

```
ANTHROPIC_API_KEY=sk-ant-...    # required
JWT_SECRET=any-random-string    # required
FRONTEND_URL=http://localhost:3000
```

---

*Data is delayed ~15 minutes. Not financial advice.*
