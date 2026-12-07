import os
import json
import logging
from typing import Optional
import anthropic

logger = logging.getLogger(__name__)

# The old model id (claude-3-5-sonnet-20241022) was retired. Haiku is plenty for turning a sentence into filters,
# and it keeps each screen cheap; override with CLAUDE_MODEL if you want a bigger model.
MODEL = os.getenv("CLAUDE_MODEL", "claude-haiku-5-5")

SYSTEM_PROMPT = (
    "You are a stock screening assistant. Parse the user's natural language query into structured "
    "JSON filters for stock screening. Return only valid JSON, no explanation text. "
    "If a filter is not mentioned, set it to null. Be generous in interpretation — if they say "
    "'oversold' assume RSI below 35-40, if they say 'high volume' assume volume ratio above 1.5, "
    "if they say 'breaking out' assume price above EMA50 with positive momentum. "
    "For dividend/yield queries: 'monthly dividend' -> dividend_frequency=monthly, "
    "'yielding X%' or 'yield over X%' -> dividend_yield min=X, "
    "'low volatility' -> beta max=1.0, 'stable' -> beta max=0.9, "
    "'high rated' or 'analyst buy' -> analyst_rating=buy, "
    "'growth' -> ema_trend=above_50 with positive momentum."
)

FILTER_SCHEMA = """
Return a JSON object with exactly these fields (set unused ones to null):
{
  "rsi": {"min": null, "max": null},
  "price": {"min": null, "max": null},
  "volume_ratio": {"min": null, "max": null},
  "momentum": {"min": null, "max": null},
  "adx": {"min": null, "max": null},
  "market_cap": {"min": null, "max": null},
  "dividend_yield": {"min": null, "max": null},
  "beta": {"min": null, "max": null},
  "ema_trend": null,
  "price_action": null,
  "sector": null,
  "bollinger": null,
  "macd": null,
  "dividend_frequency": null,
  "analyst_rating": null,
  "explanation": "plain English explanation of what this screen is looking for"
}

ema_trend values: "above_20", "above_50", "above_200", "below_50", "golden_cross", "death_cross"
price_action values: "breakout_52w_high", "near_52w_low", "above_vwap", "below_vwap"
sector values: "tech", "healthcare", "finance", "energy", "consumer", "industrial", "utilities", "materials", "real_estate"
bollinger values: "above_upper", "below_lower", "near_middle"
macd values: "bullish_cross", "bearish_cross", "positive", "negative"
dividend_frequency values: "monthly", "quarterly", "annual"
analyst_rating values: "strong_buy", "buy", "hold", "sell", "strong_sell"
dividend_yield: number as percent (e.g. 6 means 6%), use min/max range
beta: number (e.g. max=1.0 means low volatility)
"""

_client: Optional[anthropic.Anthropic] = None


def _get_client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY environment variable is not set")
        _client = anthropic.Anthropic(api_key=api_key)
    return _client


def parse_query(query: str) -> dict:
    """Parse a natural language query into structured filters using Claude."""
    client = _get_client()

    try:
        message = client.messages.create(
            model=MODEL,
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            messages=[
                {
                    "role": "user",
                    "content": f"Parse this stock screening query into JSON filters:\n\n{query}\n\n{FILTER_SCHEMA}"
                }
            ]
        )

        response_text = message.content[0].text.strip()

        # Strip markdown code fences if present
        if response_text.startswith("```"):
            lines = response_text.split("\n")
            response_text = "\n".join(lines[1:-1])

        filters = json.loads(response_text)
        return filters

    except json.JSONDecodeError as e:
        logger.error(f"Claude returned invalid JSON: {e}")
        return {"explanation": f"Screen for: {query}"}
    except Exception as e:
        logger.error(f"Claude parse error: {e}")
        return {"explanation": f"Screen for: {query}"}


def generate_stock_explanation(
    symbol: str,
    company: str,
    screen_description: str,
    rsi: float,
    vol_ratio: float,
    adx: float,
    price: float,
    ema50_dist: float,
    ema200_dist: float,
    momentum: float,
    change_pct: float,
    dividend_yield: float = 0.0,
    beta: float | None = None,
    analyst_rating: str | None = None,
) -> str:
    """Generate a 2-3 sentence AI explanation of why a stock matches the screen."""
    client = _get_client()

    fundamentals = ""
    if dividend_yield > 0:
        fundamentals += f", Dividend Yield={dividend_yield:.2f}%"
    if beta is not None:
        fundamentals += f", Beta={beta:.2f}"
    if analyst_rating:
        fundamentals += f", Analyst Rating={analyst_rating}"

    prompt = (
        f"Generate a 2-3 sentence explanation of why {symbol} ({company}) matches a screen for: "
        f"{screen_description}. "
        f"Current data: RSI={rsi:.1f}, Volume={vol_ratio:.1f}x average, ADX={adx:.1f}, "
        f"Price=${price:.2f}, vs EMA50={ema50_dist:+.1f}%, vs EMA200={ema200_dist:+.1f}%, "
        f"Momentum={momentum:+.2f}%, Day change={change_pct:+.2f}%{fundamentals}. "
        "Be specific with numbers. Sound like a knowledgeable trader explaining to a beginner. "
        "If yield or dividend data is present, mention it prominently."
    )

    try:
        message = client.messages.create(
            model=MODEL,
            max_tokens=256,
            messages=[{"role": "user", "content": prompt}]
        )
        return message.content[0].text.strip()
    except Exception as e:
        logger.error(f"Explanation generation failed for {symbol}: {e}")
        return (
            f"{symbol} matches with RSI at {rsi:.0f}, volume at {vol_ratio:.1f}x average, "
            f"and ADX strength of {adx:.0f}."
        )
