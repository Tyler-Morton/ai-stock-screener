from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


class UserCreate(BaseModel):
    email: str
    password: str


class UserLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


class ScreenQuery(BaseModel):
    query: str


class FilterRange(BaseModel):
    min: Optional[float] = None
    max: Optional[float] = None


class ParsedFilters(BaseModel):
    rsi: Optional[FilterRange] = None
    price: Optional[FilterRange] = None
    volume_ratio: Optional[FilterRange] = None
    momentum: Optional[FilterRange] = None
    adx: Optional[FilterRange] = None
    market_cap: Optional[FilterRange] = None
    ema_trend: Optional[str] = None
    price_action: Optional[str] = None
    sector: Optional[str] = None
    bollinger: Optional[str] = None
    macd: Optional[str] = None
    explanation: Optional[str] = None


class StockMetrics(BaseModel):
    symbol: str
    company: str
    sector: str
    price: float
    change_pct: float
    rsi: float
    volume_ratio: float
    adx: float
    momentum: float
    ema20: float
    ema50: float
    ema200: float
    atr: float
    vwap: Optional[float]
    bb_upper: float
    bb_middle: float
    bb_lower: float
    macd_line: float
    macd_signal: float
    macd_hist: float
    ema50_dist_pct: float
    ema200_dist_pct: float
    high_52w_dist_pct: float
    low_52w_dist_pct: float
    volume: float
    market_cap: Optional[float]


class ScreenResult(BaseModel):
    symbol: str
    company: str
    sector: str
    price: float
    change_pct: float
    rsi: float
    volume_ratio: float
    adx: float
    momentum: float
    score: float
    ai_explanation: str
    metrics: StockMetrics


class ScreenResponse(BaseModel):
    query: str
    filters: ParsedFilters
    results: List[ScreenResult]
    total_screened: int
    total_matched: int
    screen_time_ms: int


class SavedScreen(BaseModel):
    id: Optional[int] = None
    user_id: int
    query: str
    filters: dict
    result_count: int
    created_at: Optional[datetime] = None


class SaveScreenRequest(BaseModel):
    query: str
    filters: dict
    result_count: int


class ChartBar(BaseModel):
    time: int
    open: float
    high: float
    low: float
    close: float
    volume: float
