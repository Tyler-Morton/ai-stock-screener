import yfinance as yf
import pandas as pd
import numpy as np
from typing import List, Optional, Dict
import asyncio
import logging
from cache import cache, STOCK_DATA_TTL, SP500_SYMBOLS_TTL

logger = logging.getLogger(__name__)

# Sector mapping (GICS sector names to our simplified names)
SECTOR_MAP = {
    "Information Technology": "tech",
    "Technology": "tech",
    "Health Care": "healthcare",
    "Healthcare": "healthcare",
    "Financials": "finance",
    "Financial Services": "finance",
    "Energy": "energy",
    "Consumer Discretionary": "consumer",
    "Consumer Staples": "consumer",
    "Industrials": "industrial",
    "Utilities": "utilities",
    "Materials": "materials",
    "Real Estate": "real_estate",
    "Communication Services": "tech",
    "Telecommunications": "tech",
}


def fetch_sp500_symbols() -> List[Dict]:
    """Fetch S&P 500 symbols and metadata from Wikipedia."""
    cached = cache.get("sp500_symbols")
    if cached is not None:
        return cached

    try:
        tables = pd.read_html("https://en.wikipedia.org/wiki/List_of_S%26P_500_companies")
        df = tables[0]
        symbols = []
        for _, row in df.iterrows():
            ticker = str(row.get("Symbol", row.get("Ticker symbol", ""))).strip().replace(".", "-")
            company = str(row.get("Security", row.get("Company", ""))).strip()
            sector = str(row.get("GICS Sector", row.get("Sector", ""))).strip()
            symbols.append({
                "symbol": ticker,
                "company": company,
                "sector": SECTOR_MAP.get(sector, sector.lower()),
            })
        cache.set("sp500_symbols", symbols, SP500_SYMBOLS_TTL)
        logger.info(f"Fetched {len(symbols)} S&P 500 symbols")
        return symbols
    except Exception as e:
        logger.error(f"Failed to fetch S&P 500 symbols: {e}")
        # Fallback minimal list
        return _fallback_symbols()


def _fallback_symbols() -> List[Dict]:
    return [
        {"symbol": "AAPL", "company": "Apple Inc.", "sector": "tech"},
        {"symbol": "MSFT", "company": "Microsoft Corporation", "sector": "tech"},
        {"symbol": "GOOGL", "company": "Alphabet Inc.", "sector": "tech"},
        {"symbol": "AMZN", "company": "Amazon.com Inc.", "sector": "consumer"},
        {"symbol": "NVDA", "company": "NVIDIA Corporation", "sector": "tech"},
        {"symbol": "META", "company": "Meta Platforms Inc.", "sector": "tech"},
        {"symbol": "TSLA", "company": "Tesla Inc.", "sector": "consumer"},
        {"symbol": "JPM", "company": "JPMorgan Chase & Co.", "sector": "finance"},
        {"symbol": "JNJ", "company": "Johnson & Johnson", "sector": "healthcare"},
        {"symbol": "V", "company": "Visa Inc.", "sector": "finance"},
        {"symbol": "XOM", "company": "Exxon Mobil Corporation", "sector": "energy"},
        {"symbol": "UNH", "company": "UnitedHealth Group", "sector": "healthcare"},
        {"symbol": "WMT", "company": "Walmart Inc.", "sector": "consumer"},
        {"symbol": "PG", "company": "Procter & Gamble Co.", "sector": "consumer"},
        {"symbol": "MA", "company": "Mastercard Inc.", "sector": "finance"},
        {"symbol": "HD", "company": "The Home Depot Inc.", "sector": "consumer"},
        {"symbol": "CVX", "company": "Chevron Corporation", "sector": "energy"},
        {"symbol": "LLY", "company": "Eli Lilly and Company", "sector": "healthcare"},
        {"symbol": "ABBV", "company": "AbbVie Inc.", "sector": "healthcare"},
        {"symbol": "BAC", "company": "Bank of America Corp.", "sector": "finance"},
    ]


def fetch_ohlcv_batch(symbols: List[str], period: str = "1y", interval: str = "1d") -> Dict[str, pd.DataFrame]:
    """Fetch OHLCV data for a batch of symbols using yfinance."""
    results = {}
    if not symbols:
        return results

    cache_key = f"ohlcv_{'-'.join(sorted(symbols[:5]))}_{len(symbols)}_{period}_{interval}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    try:
        tickers = yf.download(
            tickers=symbols,
            period=period,
            interval=interval,
            group_by="ticker",
            auto_adjust=True,
            threads=True,
            progress=False,
        )

        if len(symbols) == 1:
            sym = symbols[0]
            if not tickers.empty:
                df = tickers.copy()
                df.columns = [c.lower() for c in df.columns]
                df = df.dropna()
                if len(df) >= 30:
                    results[sym] = df
        else:
            for sym in symbols:
                try:
                    if sym in tickers.columns.get_level_values(0):
                        df = tickers[sym].copy()
                        df.columns = [c.lower() for c in df.columns]
                        df = df.dropna()
                        if len(df) >= 30:
                            results[sym] = df
                except Exception:
                    pass

        cache.set(cache_key, results, STOCK_DATA_TTL)
        return results

    except Exception as e:
        logger.error(f"Batch fetch failed: {e}")
        return results


def fetch_single_stock(symbol: str, period: str = "1y", interval: str = "1d") -> Optional[pd.DataFrame]:
    """Fetch OHLCV for a single symbol."""
    cache_key = f"stock_{symbol}_{period}_{interval}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval, auto_adjust=True)
        if df.empty or len(df) < 30:
            return None
        df.columns = [c.lower() for c in df.columns]
        df = df[["open", "high", "low", "close", "volume"]].dropna()
        cache.set(cache_key, df, STOCK_DATA_TTL)
        return df
    except Exception as e:
        logger.error(f"Failed to fetch {symbol}: {e}")
        return None


def fetch_market_cap(symbol: str) -> Optional[float]:
    """Fetch market cap for a symbol."""
    cache_key = f"mktcap_{symbol}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    try:
        info = yf.Ticker(symbol).info
        mktcap = info.get("marketCap")
        if mktcap:
            cache.set(cache_key, mktcap, STOCK_DATA_TTL)
        return mktcap
    except Exception:
        return None
