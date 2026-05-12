export interface FilterRange {
  min?: number | null;
  max?: number | null;
}

export interface ParsedFilters {
  rsi?: FilterRange | null;
  price?: FilterRange | null;
  volume_ratio?: FilterRange | null;
  momentum?: FilterRange | null;
  adx?: FilterRange | null;
  market_cap?: FilterRange | null;
  dividend_yield?: FilterRange | null;
  beta?: FilterRange | null;
  ema_trend?: string | null;
  price_action?: string | null;
  sector?: string | null;
  bollinger?: string | null;
  macd?: string | null;
  dividend_frequency?: string | null;
  analyst_rating?: string | null;
  explanation?: string | null;
}

export interface StockMetrics {
  symbol: string;
  company: string;
  sector: string;
  price: number;
  change_pct: number;
  rsi: number;
  volume_ratio: number;
  adx: number;
  momentum: number;
  ema20: number;
  ema50: number;
  ema200: number;
  atr: number;
  vwap?: number | null;
  bb_upper: number;
  bb_middle: number;
  bb_lower: number;
  macd_line: number;
  macd_signal: number;
  macd_hist: number;
  ema50_dist_pct: number;
  ema200_dist_pct: number;
  high_52w_dist_pct: number;
  low_52w_dist_pct: number;
  volume: number;
  market_cap?: number | null;
  dividend_yield: number;
  dividend_frequency?: string | null;
  beta?: number | null;
  analyst_rating?: string | null;
  analyst_score?: number | null;
}

export interface ScreenResult {
  symbol: string;
  company: string;
  sector: string;
  price: number;
  change_pct: number;
  rsi: number;
  volume_ratio: number;
  adx: number;
  momentum: number;
  dividend_yield: number;
  score: number;
  ai_explanation: string;
  metrics: StockMetrics;
}

export interface ScreenResponse {
  query: string;
  filters: ParsedFilters;
  results: ScreenResult[];
  total_screened: number;
  total_matched: number;
  screen_time_ms: number;
}

export interface ChartBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface SavedScreen {
  id: number;
  query: string;
  filters: ParsedFilters;
  result_count: number;
  created_at: string;
}

export type SortKey = keyof Pick<
  ScreenResult,
  "symbol" | "price" | "change_pct" | "rsi" | "volume_ratio" | "adx" | "dividend_yield" | "score"
>;

export type SortDirection = "asc" | "desc";
