import asyncio
import logging
import time
from typing import List, Dict, Any, Optional
from concurrent.futures import ThreadPoolExecutor

from data_fetcher import fetch_sp500_symbols, fetch_ohlcv_batch, fetch_market_cap, fetch_fundamental_info
from indicators import compute_all_indicators
from claude_parser import parse_query, generate_stock_explanation
from cache import cache, INDICATOR_TTL

logger = logging.getLogger(__name__)

BATCH_SIZE = 50
MAX_RESULTS = 20
EXPLANATION_CONCURRENCY = 5  # max parallel Claude calls for explanations


def _passes_filters(metrics: dict, filters: dict) -> bool:
    """Return True if a stock's metrics satisfy all parsed filters."""

    def in_range(val, rng):
        if rng is None:
            return True
        if isinstance(rng, dict):
            lo = rng.get("min")
            hi = rng.get("max")
        else:
            return True
        if lo is not None and val < lo:
            return False
        if hi is not None and val > hi:
            return False
        return True

    # Numeric range filters
    if not in_range(metrics.get("rsi", 50), filters.get("rsi")):
        return False
    if not in_range(metrics.get("price", 0), filters.get("price")):
        return False
    if not in_range(metrics.get("volume_ratio", 1), filters.get("volume_ratio")):
        return False
    if not in_range(metrics.get("momentum", 0), filters.get("momentum")):
        return False
    if not in_range(metrics.get("adx", 0), filters.get("adx")):
        return False

    market_cap = metrics.get("market_cap")
    mc_filter = filters.get("market_cap")
    if mc_filter and market_cap is not None:
        if not in_range(market_cap, mc_filter):
            return False

    # Dividend yield filter (value is already in percent, e.g. 6.0 = 6%)
    div_yield_filter = filters.get("dividend_yield")
    if div_yield_filter:
        div_yield = metrics.get("dividend_yield", 0.0)
        if not in_range(div_yield, div_yield_filter):
            return False

    # Beta (volatility) filter
    beta_filter = filters.get("beta")
    if beta_filter:
        beta = metrics.get("beta")
        if beta is not None and not in_range(beta, beta_filter):
            return False

    # Dividend frequency filter
    freq_filter = filters.get("dividend_frequency")
    if freq_filter:
        freq = metrics.get("dividend_frequency")
        if freq != freq_filter:
            return False

    # Analyst rating filter
    rating_filter = filters.get("analyst_rating")
    if rating_filter:
        rating = metrics.get("analyst_rating")
        # Map "buy" to also match "strong_buy"
        if rating_filter == "buy":
            if rating not in ("buy", "strong_buy"):
                return False
        elif rating_filter == "strong_buy":
            if rating != "strong_buy":
                return False
        elif rating_filter == "hold":
            if rating not in ("hold",):
                return False
        else:
            if rating != rating_filter:
                return False

    # Sector filter
    sector_filter = filters.get("sector")
    if sector_filter and metrics.get("sector", "").lower() != sector_filter.lower():
        return False

    # EMA trend filter
    ema_trend = filters.get("ema_trend")
    if ema_trend:
        price = metrics.get("price", 0)
        if ema_trend == "above_20" and price <= metrics.get("ema20", 0):
            return False
        elif ema_trend == "above_50" and price <= metrics.get("ema50", 0):
            return False
        elif ema_trend == "above_200" and price <= metrics.get("ema200", 0):
            return False
        elif ema_trend == "below_50" and price >= metrics.get("ema50", 0):
            return False
        elif ema_trend == "golden_cross" and not metrics.get("golden_cross", False):
            return False
        elif ema_trend == "death_cross" and not metrics.get("death_cross", False):
            return False

    # Price action filter
    price_action = filters.get("price_action")
    if price_action:
        if price_action == "breakout_52w_high" and metrics.get("high_52w_dist_pct", -100) < -2:
            return False
        elif price_action == "near_52w_low" and metrics.get("low_52w_dist_pct", 100) > 10:
            return False
        elif price_action == "above_vwap" and not metrics.get("above_vwap", False):
            return False
        elif price_action == "below_vwap" and metrics.get("above_vwap", True):
            return False

    # Bollinger band filter
    bollinger = filters.get("bollinger")
    if bollinger:
        price = metrics.get("price", 0)
        bb_upper = metrics.get("bb_upper", float("inf"))
        bb_lower = metrics.get("bb_lower", 0)
        bb_middle = metrics.get("bb_middle", price)
        if bollinger == "above_upper" and price <= bb_upper:
            return False
        elif bollinger == "below_lower" and price >= bb_lower:
            return False
        elif bollinger == "near_middle":
            pct_from_middle = abs(price - bb_middle) / bb_middle if bb_middle != 0 else 1
            if pct_from_middle > 0.02:
                return False

    # MACD filter
    macd_filter = filters.get("macd")
    if macd_filter:
        macd_hist = metrics.get("macd_hist", 0)
        prev_hist = metrics.get("macd_prev_hist", 0)
        macd_line = metrics.get("macd_line", 0)
        if macd_filter == "bullish_cross" and not (prev_hist < 0 and macd_hist >= 0):
            return False
        elif macd_filter == "bearish_cross" and not (prev_hist > 0 and macd_hist <= 0):
            return False
        elif macd_filter == "positive" and macd_line <= 0:
            return False
        elif macd_filter == "negative" and macd_line >= 0:
            return False

    return True


def _score_stock(metrics: dict, filters: dict) -> float:
    """Score 0-100 based on how well the stock matches filters."""
    score = 50.0
    bonuses = []

    rsi = metrics.get("rsi", 50)
    rsi_filter = filters.get("rsi")
    if rsi_filter and isinstance(rsi_filter, dict):
        rsi_max = rsi_filter.get("max")
        if rsi_max and rsi < rsi_max:
            # More oversold = higher score
            bonuses.append(min(20, (rsi_max - rsi) / rsi_max * 20))

    vol_ratio = metrics.get("volume_ratio", 1)
    vol_filter = filters.get("volume_ratio")
    if vol_filter and isinstance(vol_filter, dict):
        vol_min = vol_filter.get("min", 1)
        if vol_ratio > vol_min:
            bonuses.append(min(15, (vol_ratio - vol_min) * 5))

    adx = metrics.get("adx", 0)
    if adx > 25:
        bonuses.append(min(10, (adx - 25) / 5))

    momentum = metrics.get("momentum", 0)
    if filters.get("ema_trend") in ("above_50", "above_200") and momentum > 0:
        bonuses.append(min(10, momentum * 100))

    if metrics.get("golden_cross"):
        bonuses.append(10)

    # Dividend yield bonus — reward higher yields when a yield filter is active
    div_yield = metrics.get("dividend_yield", 0.0)
    div_yield_filter = filters.get("dividend_yield")
    if div_yield_filter and isinstance(div_yield_filter, dict):
        min_yield = div_yield_filter.get("min", 0)
        if min_yield and div_yield > min_yield:
            bonuses.append(min(15, (div_yield - min_yield) * 2))
    elif div_yield > 3:
        bonuses.append(min(8, div_yield))  # small bonus even without explicit filter

    # Low beta bonus (stability)
    beta = metrics.get("beta")
    beta_filter = filters.get("beta")
    if beta_filter and isinstance(beta_filter, dict) and beta is not None:
        beta_max = beta_filter.get("max")
        if beta_max and beta < beta_max:
            bonuses.append(min(8, (beta_max - beta) * 8))

    # Analyst rating bonus
    rating = metrics.get("analyst_rating")
    if rating in ("strong_buy", "buy"):
        bonuses.append(8 if rating == "strong_buy" else 5)

    high_52w_dist = metrics.get("high_52w_dist_pct", -100)
    if high_52w_dist > -5:
        bonuses.append(5)

    score += sum(bonuses)
    return min(100.0, max(0.0, score))


def _compute_metrics_for_symbol(symbol_info: dict) -> Optional[dict]:
    """Fetch data and compute all indicators for one symbol."""
    symbol = symbol_info["symbol"]
    cache_key = f"metrics_{symbol}"
    cached = cache.get(cache_key)
    if cached is not None:
        # Fundamentals are cached separately — merge them in
        fundamentals = fetch_fundamental_info(symbol)
        return {
            **cached,
            **fundamentals,
            "symbol": symbol,
            "company": symbol_info["company"],
            "sector": symbol_info["sector"],
        }

    from data_fetcher import fetch_single_stock
    df = fetch_single_stock(symbol, period="1y", interval="1d")
    if df is None:
        return None

    indicators = compute_all_indicators(df)
    if not indicators:
        return None

    cache.set(cache_key, indicators, INDICATOR_TTL)

    # Fetch fundamentals (dividend yield, beta, analyst rating) — cached 24h internally
    fundamentals = fetch_fundamental_info(symbol)

    return {
        **indicators,
        **fundamentals,
        "symbol": symbol,
        "company": symbol_info["company"],
        "sector": symbol_info["sector"],
        "market_cap": None,
    }


def _process_batch(batch: List[dict]) -> List[dict]:
    """Process a batch of symbols and return their metrics."""
    results = []
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = {executor.submit(_compute_metrics_for_symbol, s): s for s in batch}
        for future in futures:
            try:
                result = future.result(timeout=30)
                if result:
                    results.append(result)
            except Exception as e:
                logger.warning(f"Symbol processing failed: {e}")
    return results


async def run_screen(query: str) -> dict:
    """
    Main screening function.
    1. Parse query with Claude
    2. Fetch and compute indicators for all S&P 500 stocks
    3. Apply filters and score
    4. Generate AI explanations for top matches
    5. Return results
    """
    start_ms = int(time.time() * 1000)

    # Parse query with Claude
    filters = await asyncio.get_event_loop().run_in_executor(None, parse_query, query)

    # Fetch all S&P 500 symbols
    all_symbols = await asyncio.get_event_loop().run_in_executor(None, fetch_sp500_symbols)

    # Process in batches
    loop = asyncio.get_event_loop()
    all_metrics = []
    batches = [all_symbols[i:i + BATCH_SIZE] for i in range(0, len(all_symbols), BATCH_SIZE)]

    batch_tasks = [
        loop.run_in_executor(None, _process_batch, batch)
        for batch in batches
    ]
    batch_results = await asyncio.gather(*batch_tasks, return_exceptions=True)
    for result in batch_results:
        if isinstance(result, list):
            all_metrics.extend(result)

    total_screened = len(all_metrics)

    # Apply filters
    matched = []
    for m in all_metrics:
        try:
            if _passes_filters(m, filters):
                score = _score_stock(m, filters)
                matched.append((score, m))
        except Exception as e:
            logger.warning(f"Filter error for {m.get('symbol')}: {e}")

    # Sort by score descending, take top MAX_RESULTS
    matched.sort(key=lambda x: x[0], reverse=True)
    top_matches = matched[:MAX_RESULTS]

    screen_description = filters.get("explanation", query)

    # Generate explanations in parallel (with concurrency limit)
    semaphore = asyncio.Semaphore(EXPLANATION_CONCURRENCY)

    async def explain_one(score: float, m: dict) -> dict:
        async with semaphore:
            explanation = await loop.run_in_executor(
                None,
                generate_stock_explanation,
                m["symbol"],
                m["company"],
                screen_description,
                m.get("rsi", 0),
                m.get("volume_ratio", 1),
                m.get("adx", 0),
                m.get("price", 0),
                m.get("ema50_dist_pct", 0),
                m.get("ema200_dist_pct", 0),
                m.get("momentum", 0),
                m.get("change_pct", 0),
                m.get("dividend_yield", 0.0),
                m.get("beta"),
                m.get("analyst_rating"),
            )
            return {
                "symbol": m["symbol"],
                "company": m["company"],
                "sector": m.get("sector", ""),
                "price": round(m.get("price", 0), 2),
                "change_pct": round(m.get("change_pct", 0), 2),
                "rsi": round(m.get("rsi", 0), 1),
                "volume_ratio": round(m.get("volume_ratio", 1), 2),
                "adx": round(m.get("adx", 0), 1),
                "momentum": round(m.get("momentum", 0), 3),
                "dividend_yield": round(m.get("dividend_yield", 0.0), 2),
                "score": round(score, 1),
                "ai_explanation": explanation,
                "metrics": {
                    "symbol": m["symbol"],
                    "company": m["company"],
                    "sector": m.get("sector", ""),
                    "price": round(m.get("price", 0), 2),
                    "change_pct": round(m.get("change_pct", 0), 2),
                    "rsi": round(m.get("rsi", 0), 1),
                    "volume_ratio": round(m.get("volume_ratio", 1), 2),
                    "adx": round(m.get("adx", 0), 1),
                    "momentum": round(m.get("momentum", 0), 3),
                    "ema20": m.get("ema20", 0),
                    "ema50": m.get("ema50", 0),
                    "ema200": m.get("ema200", 0),
                    "atr": m.get("atr", 0),
                    "vwap": m.get("vwap"),
                    "bb_upper": m.get("bb_upper", 0),
                    "bb_middle": m.get("bb_middle", 0),
                    "bb_lower": m.get("bb_lower", 0),
                    "macd_line": m.get("macd_line", 0),
                    "macd_signal": m.get("macd_signal", 0),
                    "macd_hist": m.get("macd_hist", 0),
                    "ema50_dist_pct": m.get("ema50_dist_pct", 0),
                    "ema200_dist_pct": m.get("ema200_dist_pct", 0),
                    "high_52w_dist_pct": m.get("high_52w_dist_pct", 0),
                    "low_52w_dist_pct": m.get("low_52w_dist_pct", 0),
                    "volume": m.get("volume", 0),
                    "market_cap": m.get("market_cap"),
                    "dividend_yield": round(m.get("dividend_yield", 0.0), 2),
                    "dividend_frequency": m.get("dividend_frequency"),
                    "beta": m.get("beta"),
                    "analyst_rating": m.get("analyst_rating"),
                    "analyst_score": m.get("analyst_score"),
                },
            }

    explanation_tasks = [explain_one(score, m) for score, m in top_matches]
    results = await asyncio.gather(*explanation_tasks, return_exceptions=True)
    final_results = [r for r in results if isinstance(r, dict)]

    elapsed_ms = int(time.time() * 1000) - start_ms

    return {
        "query": query,
        "filters": filters,
        "results": final_results,
        "total_screened": total_screened,
        "total_matched": len(matched),
        "screen_time_ms": elapsed_ms,
    }
