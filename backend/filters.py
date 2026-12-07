"""The filter contract between Claude and the screener.

Claude proposes filters; this module decides what is allowed. Anything outside the contract (an unknown key, a
made-up enum value, a string where a number belongs, min > max) is dropped or fixed here, so a bad model answer
can only make a screen broader, never crash it or silently filter on garbage.
"""
from typing import Any

RANGE_FIELDS = ("rsi", "price", "volume_ratio", "momentum", "adx", "market_cap", "dividend_yield", "beta")

ENUM_FIELDS = {
    "ema_trend": ("above_20", "above_50", "above_200", "below_50", "golden_cross", "death_cross"),
    "price_action": ("breakout_52w_high", "near_52w_low", "above_vwap", "below_vwap"),
    "sector": ("tech", "healthcare", "finance", "energy", "consumer", "industrial", "utilities", "materials",
               "real_estate"),
    "bollinger": ("above_upper", "below_lower", "near_middle"),
    "macd": ("bullish_cross", "bearish_cross", "positive", "negative"),
    "dividend_frequency": ("monthly", "quarterly", "annual"),
    "analyst_rating": ("strong_buy", "buy", "hold", "sell", "strong_sell"),
}

# Values outside these bounds can't be real, so they are treated as "no limit".
BOUNDS = {"rsi": (0, 100), "adx": (0, 100), "dividend_yield": (0, 100), "price": (0, None),
          "volume_ratio": (0, None), "market_cap": (0, None)}


def json_schema() -> dict:
    """JSON Schema for the screening tool, so Claude's output is structured instead of free text."""
    rng = {"type": ["object", "null"],
           "properties": {"min": {"type": ["number", "null"]}, "max": {"type": ["number", "null"]}}}
    props: dict[str, Any] = {f: rng for f in RANGE_FIELDS}
    for f, values in ENUM_FIELDS.items():
        props[f] = {"type": ["string", "null"], "enum": [*values, None]}
    props["explanation"] = {"type": "string",
                            "description": "Plain-English explanation of what this screen is looking for"}
    return {"type": "object", "properties": props, "required": ["explanation"]}


def _number(x: Any) -> float | None:
    if isinstance(x, bool) or x is None:
        return None
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def _clean_range(field: str, raw: Any) -> dict | None:
    if not isinstance(raw, dict):
        return None
    lo, hi = _number(raw.get("min")), _number(raw.get("max"))
    floor, ceil = BOUNDS.get(field, (None, None))
    if lo is not None and ((floor is not None and lo < floor) or (ceil is not None and lo > ceil)):
        lo = None
    if hi is not None and ((floor is not None and hi < floor) or (ceil is not None and hi > ceil)):
        hi = None
    if lo is not None and hi is not None and lo > hi:
        lo, hi = hi, lo
    if lo is None and hi is None:
        return None
    return {"min": lo, "max": hi}


def validate(raw: Any, query: str = "") -> dict:
    """Return a safe filter dict: known keys only, valid enum values, sane numeric ranges."""
    raw = raw if isinstance(raw, dict) else {}
    out: dict[str, Any] = {}
    for f in RANGE_FIELDS:
        out[f] = _clean_range(f, raw.get(f))
    for f, values in ENUM_FIELDS.items():
        v = raw.get(f)
        v = v.strip().lower() if isinstance(v, str) else None
        out[f] = v if v in values else None
    explanation = raw.get("explanation")
    out["explanation"] = explanation.strip() if isinstance(explanation, str) and explanation.strip() \
        else f"Screen for: {query}"
    return out
