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

1. **Parse** — the query goes to Claude with a single tool, `set_screen_filters`, whose input schema *is* the filter contract, and `tool_choice` forces Claude to answer through it. There's no free text to scrape. Vague language like "oversold" maps to `rsi: { max: 40 }`, "high volume" maps to `volume_ratio: { min: 1.5 }`, "breaking out" maps to `ema_trend: "above_50"` with positive momentum, "monthly dividend" maps to `dividend_frequency: "monthly"`, "yielding 6%" maps to `dividend_yield: { min: 6 }`, and "low volatility" maps to `beta: { max: 1.0 }`.

   A schema is a request, not a guarantee, so every answer then goes through `filters.validate()`: unknown keys are dropped, made-up enum values become null, impossible numbers (RSI of 140) are ignored, and a swapped min/max is fixed. A bad model answer can only make a screen broader; it can't crash the screener or quietly filter on garbage. If the API call fails, the user still gets an unfiltered screen instead of an error.

2. **Explain** — after screening, the top matches each get a separate Claude call with the stock's actual numbers injected. It returns a 2–3 sentence explanation written from the perspective of a trader talking to a beginner. These run concurrently (up to 5 at a time) to keep latency down.

---

## Tech stack

| | |
|---|---|
| Frontend | Next.js 14, Tailwind CSS |
| Backend | Python FastAPI |
| AI | Claude (Anthropic API, tool use); model set by `CLAUDE_MODEL`, default Haiku |
| Stock data | yfinance — free, 15-min delayed |
| Charts | TradingView Lightweight Charts |
| Auth | JWT + bcrypt, no third-party |
| DB | SQLite |

---

## Running locally

**Prerequisites:** Python 3.11+, Node 18+, [Anthropic API key](https://console.anthropic.com)

```bash
git clone https://github.com/Tyler-Morton/ai-stock-screener.git
cd ai-stock-screener
```

**Backend:**
```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env          # add your ANTHROPIC_API_KEY and JWT_SECRET
uvicorn main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:3000` and the API at `http://localhost:8000`.

---

## Environment variables

```
ANTHROPIC_API_KEY=sk-ant-...    # required — get one at console.anthropic.com
JWT_SECRET=any-random-string    # required — any long random string works
FRONTEND_URL=http://localhost:3000
```

---

*Data is delayed ~15 minutes. Not financial advice.*

## Tests

```bash
cd backend
pip install -r requirements.txt -r requirements-dev.txt
python -m pytest tests
```

The tests mock the Claude client, so they run offline and cost nothing. They cover the filter contract (unknown keys, bad enums, impossible ranges) and the parser's fallbacks when the API errors or replies without the tool.
