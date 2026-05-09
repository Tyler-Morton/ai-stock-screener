import pandas as pd
import numpy as np
from typing import Tuple


def ema(series: pd.Series, period: int) -> pd.Series:
    return series.ewm(span=period, adjust=False).mean()


def compute_ema20(df: pd.DataFrame) -> pd.Series:
    return ema(df["close"], 20)


def compute_ema50(df: pd.DataFrame) -> pd.Series:
    return ema(df["close"], 50)


def compute_ema200(df: pd.DataFrame) -> pd.Series:
    return ema(df["close"], 200)


def compute_rsi(df: pd.DataFrame, period: int = 14) -> pd.Series:
    delta = df["close"].diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.ewm(com=period - 1, adjust=False).mean()
    avg_loss = loss.ewm(com=period - 1, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    return 100 - (100 / (1 + rs))


def compute_atr(df: pd.DataFrame, period: int = 14) -> pd.Series:
    high = df["high"]
    low = df["low"]
    prev_close = df["close"].shift(1)
    tr = pd.concat([
        high - low,
        (high - prev_close).abs(),
        (low - prev_close).abs()
    ], axis=1).max(axis=1)
    return tr.ewm(com=period - 1, adjust=False).mean()


def compute_vwap(df: pd.DataFrame) -> pd.Series:
    """Intraday VWAP — meaningful only on intraday data; falls back to rolling 20-bar on daily."""
    typical = (df["high"] + df["low"] + df["close"]) / 3
    cum_vol = df["volume"].cumsum()
    cum_tp_vol = (typical * df["volume"]).cumsum()
    return cum_tp_vol / cum_vol.replace(0, np.nan)


def compute_volume_ratio(df: pd.DataFrame, period: int = 20) -> pd.Series:
    avg_vol = df["volume"].rolling(period).mean()
    return df["volume"] / avg_vol.replace(0, np.nan)


def compute_momentum(df: pd.DataFrame) -> pd.Series:
    """Average of 5, 10, 20-bar returns."""
    r5 = df["close"].pct_change(5)
    r10 = df["close"].pct_change(10)
    r20 = df["close"].pct_change(20)
    return (r5 + r10 + r20) / 3


def compute_adx(df: pd.DataFrame, period: int = 14) -> pd.Series:
    high = df["high"]
    low = df["low"]
    prev_high = high.shift(1)
    prev_low = low.shift(1)
    prev_close = df["close"].shift(1)

    tr = pd.concat([
        high - low,
        (high - prev_close).abs(),
        (low - prev_close).abs()
    ], axis=1).max(axis=1)

    plus_dm = high - prev_high
    minus_dm = prev_low - low
    plus_dm = plus_dm.where((plus_dm > minus_dm) & (plus_dm > 0), 0.0)
    minus_dm = minus_dm.where((minus_dm > plus_dm) & (minus_dm > 0), 0.0)

    atr_s = tr.ewm(com=period - 1, adjust=False).mean()
    plus_di = 100 * plus_dm.ewm(com=period - 1, adjust=False).mean() / atr_s.replace(0, np.nan)
    minus_di = 100 * minus_dm.ewm(com=period - 1, adjust=False).mean() / atr_s.replace(0, np.nan)

    dx = 100 * (plus_di - minus_di).abs() / (plus_di + minus_di).replace(0, np.nan)
    return dx.ewm(com=period - 1, adjust=False).mean()


def compute_bollinger_bands(df: pd.DataFrame, period: int = 20, std_dev: float = 2.0) -> Tuple[pd.Series, pd.Series, pd.Series]:
    middle = df["close"].rolling(period).mean()
    std = df["close"].rolling(period).std()
    upper = middle + std_dev * std
    lower = middle - std_dev * std
    return upper, middle, lower


def compute_macd(df: pd.DataFrame, fast: int = 12, slow: int = 26, signal: int = 9) -> Tuple[pd.Series, pd.Series, pd.Series]:
    fast_ema = ema(df["close"], fast)
    slow_ema = ema(df["close"], slow)
    macd_line = fast_ema - slow_ema
    signal_line = ema(macd_line, signal)
    histogram = macd_line - signal_line
    return macd_line, signal_line, histogram


def compute_ema_distance_pct(price: float, ema_val: float) -> float:
    if ema_val == 0 or np.isnan(ema_val):
        return 0.0
    return ((price - ema_val) / ema_val) * 100


def compute_52w_distances(df: pd.DataFrame) -> Tuple[float, float]:
    """Returns (dist_from_52w_high_pct, dist_from_52w_low_pct)."""
    if len(df) < 2:
        return 0.0, 0.0
    window = min(252, len(df))
    recent = df["close"].iloc[-window:]
    high_52w = recent.max()
    low_52w = recent.min()
    current = df["close"].iloc[-1]
    dist_high = ((current - high_52w) / high_52w) * 100 if high_52w != 0 else 0.0
    dist_low = ((current - low_52w) / low_52w) * 100 if low_52w != 0 else 0.0
    return dist_high, dist_low


def compute_all_indicators(df: pd.DataFrame) -> dict:
    """Compute all indicators and return the latest values as a dict."""
    if len(df) < 30:
        return {}

    df = df.copy()
    df.columns = [c.lower() for c in df.columns]

    last = df.iloc[-1]
    prev = df.iloc[-2]

    ema20_s = compute_ema20(df)
    ema50_s = compute_ema50(df)
    ema200_s = compute_ema200(df)
    rsi_s = compute_rsi(df)
    atr_s = compute_atr(df)
    vwap_s = compute_vwap(df)
    vol_ratio_s = compute_volume_ratio(df)
    mom_s = compute_momentum(df)
    adx_s = compute_adx(df)
    bb_upper_s, bb_mid_s, bb_lower_s = compute_bollinger_bands(df)
    macd_line_s, macd_sig_s, macd_hist_s = compute_macd(df)

    price = float(last["close"])
    ema20_val = float(ema20_s.iloc[-1])
    ema50_val = float(ema50_s.iloc[-1])
    ema200_val = float(ema200_s.iloc[-1])

    high_52w_dist, low_52w_dist = compute_52w_distances(df)

    # detect golden/death cross
    ema50_prev = float(ema50_s.iloc[-2])
    ema200_prev = float(ema200_s.iloc[-2])
    golden_cross = ema50_prev < ema200_prev and ema50_val >= ema200_val
    death_cross = ema50_prev > ema200_prev and ema50_val <= ema200_val

    change_pct = float(((last["close"] - prev["close"]) / prev["close"]) * 100)

    return {
        "price": price,
        "change_pct": round(change_pct, 2),
        "ema20": round(ema20_val, 4),
        "ema50": round(ema50_val, 4),
        "ema200": round(ema200_val, 4),
        "rsi": round(float(rsi_s.iloc[-1]), 2),
        "atr": round(float(atr_s.iloc[-1]), 4),
        "vwap": round(float(vwap_s.iloc[-1]), 4) if not np.isnan(float(vwap_s.iloc[-1])) else None,
        "volume_ratio": round(float(vol_ratio_s.iloc[-1]), 2),
        "momentum": round(float(mom_s.iloc[-1]) * 100, 4),  # in percent
        "adx": round(float(adx_s.iloc[-1]), 2),
        "bb_upper": round(float(bb_upper_s.iloc[-1]), 4),
        "bb_middle": round(float(bb_mid_s.iloc[-1]), 4),
        "bb_lower": round(float(bb_lower_s.iloc[-1]), 4),
        "macd_line": round(float(macd_line_s.iloc[-1]), 4),
        "macd_signal": round(float(macd_sig_s.iloc[-1]), 4),
        "macd_hist": round(float(macd_hist_s.iloc[-1]), 4),
        "macd_prev_hist": round(float(macd_hist_s.iloc[-2]), 4),
        "ema50_dist_pct": round(compute_ema_distance_pct(price, ema50_val), 2),
        "ema200_dist_pct": round(compute_ema_distance_pct(price, ema200_val), 2),
        "high_52w_dist_pct": round(high_52w_dist, 2),
        "low_52w_dist_pct": round(low_52w_dist, 2),
        "volume": float(last["volume"]),
        "golden_cross": golden_cross,
        "death_cross": death_cross,
        "above_vwap": price > float(vwap_s.iloc[-1]) if not np.isnan(float(vwap_s.iloc[-1])) else False,
    }
