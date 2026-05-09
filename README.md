# ClearScreen — AI-Powered Stock Screener

> **Screen 500+ S&P 500 stocks using plain English.** Type what you're looking for instead of manually setting dozens of filters — Claude AI parses your intent, computes 15+ technical indicators across the entire index, ranks every match, and explains each result in plain English.

**Example query:** *"Show me oversold tech stocks with RSI under 40, high volume, and price holding above the 200-day EMA"*

---

## Features

- **Natural language screening** — describe stocks in plain English; no filter UI required
- **Full S&P 500 coverage** — scans all 500+ stocks on every query using parallel batch processing
- **15+ technical indicators** — RSI, EMA (20/50/200), ADX, MACD, Bollinger Bands, ATR, VWAP, volume ratio, momentum, 52-week distances, golden/death cross detection
- **AI-generated explanations** — every result comes with a trader-style explanation of why it matched, using exact current numbers
- **Scored & ranked results** — each match is scored 0–100 based on how well it satisfies all criteria
- **Interactive charts** — TradingView Lightweight Charts with 6-month candlestick view for any result
- **Parsed filter badges** — see exactly which filters Claude extracted from your query, with one-click removal
- **JWT authentication** — sign up and save/manage your screens across sessions
- **Smart caching** — TTL-based in-memory cache (15 min for price data, 5 min for indicators, 24 hr for symbol list) keeps repeat queries fast

---

## Demo

| Query | What it finds |
|-------|--------------|
| `oversold tech stocks with high volume` | Tech sector, RSI < 35-40, volume ratio > 1.5x |
| `breaking out above 200 EMA with strong ADX` | Price > EMA200, ADX > 25, positive momentum |
| `healthcare stocks near 52-week lows` | Healthcare sector, within 10% of 52W low |
| `golden cross with bullish MACD crossover` | EMA50 just crossed above EMA200, MACD histogram turned positive |

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Frontend** | Next.js 14 (App Router), Tailwind CSS | Fast, modern React with server components |
| **Backend** | Python FastAPI | Async, high-performance API with automatic docs |
| **AI** | Anthropic Claude 3.5 Sonnet | Best-in-class natural language understanding |
| **Stock Data** | yfinance | Free real-time S&P 500 OHLCV data (15-min delay) |
| **Charts** | TradingView Lightweight Charts | Professional-grade financial charting |
| **Auth** | JWT (python-jose + bcrypt) | Stateless, secure, no third-party dependency |
| **Database** | SQLite | Zero-setup persistent storage for saved screens |
| **Cache** | In-memory TTL dict | Eliminates redundant API calls between queries |

---

## Architecture

```
User types natural language query
           │
           ▼
  ┌─────────────────┐
  │  Claude 3.5     │  Parses intent → structured filter JSON
  │  Sonnet         │  (RSI ranges, EMA trends, sectors, MACD, etc.)
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Data Fetcher   │  Loads S&P 500 symbols from Wikipedia
  │  (yfinance)     │  Downloads 1yr daily OHLCV in parallel batches of 50
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Indicators     │  Computes 15+ indicators per stock
  │  Engine         │  RSI, EMA, ADX, MACD, BB, VWAP, ATR, momentum...
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Screener       │  Applies filters, scores 0–100, ranks matches
  │  + Scorer       │  Runs in parallel with asyncio + ThreadPoolExecutor
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Claude 3.5     │  Generates per-stock explanation with exact numbers
  │  Sonnet         │  (concurrent, up to 5 parallel API calls)
  └────────┬────────┘
           │
           ▼
     Top 20 ranked results with AI explanations → Frontend
```

---

## Project Structure

```
clearscreen/
├── backend/
│   ├── main.py           # FastAPI app, all routes
│   ├── screener.py       # Core screening + scoring + async orchestration
│   ├── claude_parser.py  # NLP → structured filters via Claude API
│   ├── indicators.py     # All 15+ technical indicator computations
│   ├── data_fetcher.py   # yfinance + S&P 500 symbol fetching
│   ├── cache.py          # In-memory TTL cache
│   ├── auth.py           # JWT auth, bcrypt password hashing
│   ├── database.py       # SQLite schema + connection management
│   ├── models.py         # Pydantic request/response models
│   └── requirements.txt
│
└── frontend/
    ├── app/
    │   ├── page.tsx           # Landing page with typewriter demo
    │   ├── dashboard/page.tsx # Main screener interface
    │   ├── login/page.tsx
    │   └── signup/page.tsx
    ├── components/
    │   ├── QueryBox.tsx        # Natural language input + example chips
    │   ├── ResultsTable.tsx    # Sortable, expandable results table
    │   ├── StockCard.tsx       # Per-stock detail card with metrics
    │   ├── StockChart.tsx      # TradingView candlestick chart
    │   ├── FilterBadges.tsx    # Visual filter pills with remove buttons
    │   ├── Navbar.tsx
    │   └── LoadingSpinner.tsx
    └── lib/
        ├── api.ts    # All fetch calls to backend
        └── types.ts  # TypeScript interfaces
```

---

## Getting Started

### Prerequisites
- Python 3.11+ 
- Node.js 18+
- Anthropic API key — [get one here](https://console.anthropic.com)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/clearscreen.git
cd clearscreen
```

### 2. Backend setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Configure environment
cp ../.env.example .env
# Edit .env — add your ANTHROPIC_API_KEY and a random JWT_SECRET
```

### 3. Start the backend
```bash
uvicorn main:app --reload
# API running at http://localhost:8000
# Docs at http://localhost:8000/docs
```

### 4. Frontend setup
```bash
cd ../frontend
npm install
npm run dev
# App running at http://localhost:3000
```

### 5. Quick API test
```bash
curl -X POST http://localhost:8000/api/screen \
  -H "Content-Type: application/json" \
  -d '{"query": "oversold tech stocks with high volume"}'
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/screen` | Run a natural language screen |
| `GET` | `/api/stock/{symbol}/chart` | Get OHLCV bars for charting |
| `POST` | `/api/auth/signup` | Create account, returns JWT |
| `POST` | `/api/auth/login` | Login, returns JWT |
| `GET` | `/api/screens/saved` | Get saved screens (auth required) |
| `POST` | `/api/screens/save` | Save a screen (auth required) |
| `DELETE`| `/api/screens/saved/{id}` | Delete a saved screen (auth required) |
| `GET` | `/api/health` | Health check |

Interactive API docs available at `http://localhost:8000/docs` when backend is running.

---

## Supported Filter Fields

Claude automatically extracts these from your natural language query:

| Filter | Description | Example phrase |
|--------|-------------|----------------|
| `rsi` | RSI range | "oversold", "RSI under 40" |
| `price` | Price range | "under $50", "between $100 and $500" |
| `volume_ratio` | Volume vs 20-bar avg | "high volume", "volume spike" |
| `adx` | Trend strength (0–100) | "strong trend", "ADX above 25" |
| `momentum` | Avg 5/10/20-bar return | "strong momentum", "accelerating" |
| `ema_trend` | Price vs moving averages | "above 200 EMA", "golden cross" |
| `macd` | MACD signal | "bullish MACD crossover" |
| `bollinger` | Bollinger Band position | "below lower band", "BB squeeze" |
| `price_action` | Key price levels | "breaking out", "near 52-week low" |
| `sector` | GICS sector | "tech", "healthcare", "finance" |
| `market_cap` | Market cap in dollars | "large cap", "over $10 billion" |

---

## Environment Variables

```bash
# Required
ANTHROPIC_API_KEY=sk-ant-...     # From console.anthropic.com
JWT_SECRET=your-random-secret    # Any random string

# Optional
FRONTEND_URL=http://localhost:3000
```

---

## Disclaimer

ClearScreen is built for educational and informational purposes only. It does not constitute financial advice. Stock data is delayed approximately 15 minutes via yfinance. Always conduct your own research before making any investment decisions.

---

*Built with Next.js 14, FastAPI, and Claude 3.5 Sonnet*
