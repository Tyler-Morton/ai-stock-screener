"use client";

import { X } from "lucide-react";
import type { ParsedFilters } from "@/lib/types";

interface FilterBadgesProps {
  filters: ParsedFilters;
  onRemove?: (key: keyof ParsedFilters) => void;
}

function formatRange(key: string, range: { min?: number | null; max?: number | null }): string {
  const label = key.toUpperCase().replace("_", " ");
  if (range.min != null && range.max != null) return `${label} ${range.min}–${range.max}`;
  if (range.max != null) return `${label} < ${range.max}`;
  if (range.min != null) return `${label} > ${range.min}`;
  return label;
}

function formatEMATrend(v: string): string {
  const map: Record<string, string> = {
    above_20: "Above EMA20",
    above_50: "Above EMA50",
    above_200: "Above EMA200",
    below_50: "Below EMA50",
    golden_cross: "Golden Cross",
    death_cross: "Death Cross",
  };
  return map[v] || v;
}

function formatPriceAction(v: string): string {
  const map: Record<string, string> = {
    breakout_52w_high: "Breakout 52W High",
    near_52w_low: "Near 52W Low",
    above_vwap: "Above VWAP",
    below_vwap: "Below VWAP",
  };
  return map[v] || v;
}

function formatMACD(v: string): string {
  const map: Record<string, string> = {
    bullish_cross: "MACD Bullish Cross",
    bearish_cross: "MACD Bearish Cross",
    positive: "MACD Positive",
    negative: "MACD Negative",
  };
  return map[v] || v;
}

function formatBollinger(v: string): string {
  const map: Record<string, string> = {
    above_upper: "Above BB Upper",
    below_lower: "Below BB Lower",
    near_middle: "Near BB Middle",
  };
  return map[v] || v;
}

const BADGE_COLORS: Record<string, string> = {
  rsi: "bg-blue-900/40 border-blue-700/40 text-blue-300",
  price: "bg-sky-900/40 border-sky-700/40 text-sky-300",
  volume_ratio: "bg-blue-800/40 border-blue-600/40 text-blue-200",
  momentum: "bg-amber-900/40 border-amber-700/40 text-amber-300",
  adx: "bg-cyan-900/40 border-cyan-700/40 text-cyan-300",
  market_cap: "bg-sky-950/40 border-sky-800/40 text-sky-300",
  ema_trend: "bg-blue-950/40 border-blue-700/40 text-blue-300",
  price_action: "bg-blue-900/30 border-blue-600/30 text-blue-200",
  sector: "bg-sky-900/40 border-sky-700/40 text-sky-200",
  bollinger: "bg-blue-800/30 border-blue-600/30 text-blue-300",
  macd: "bg-cyan-950/40 border-cyan-800/40 text-cyan-300",
  dividend_yield: "bg-green-900/40 border-green-700/40 text-green-300",
  dividend_frequency: "bg-green-950/40 border-green-800/40 text-green-300",
  beta: "bg-purple-900/40 border-purple-700/40 text-purple-300",
  analyst_rating: "bg-amber-900/40 border-amber-700/40 text-amber-300",
};

export default function FilterBadges({ filters, onRemove }: FilterBadgesProps) {
  const badges: Array<{ key: keyof ParsedFilters; label: string }> = [];

  if (filters.rsi?.min != null || filters.rsi?.max != null)
    badges.push({ key: "rsi", label: formatRange("RSI", filters.rsi!) });
  if (filters.price?.min != null || filters.price?.max != null)
    badges.push({ key: "price", label: formatRange("Price $", filters.price!) });
  if (filters.volume_ratio?.min != null || filters.volume_ratio?.max != null)
    badges.push({ key: "volume_ratio", label: formatRange("Vol Ratio", filters.volume_ratio!) });
  if (filters.momentum?.min != null || filters.momentum?.max != null)
    badges.push({ key: "momentum", label: formatRange("Momentum", filters.momentum!) });
  if (filters.adx?.min != null || filters.adx?.max != null)
    badges.push({ key: "adx", label: formatRange("ADX", filters.adx!) });
  if (filters.market_cap?.min != null || filters.market_cap?.max != null)
    badges.push({ key: "market_cap", label: formatRange("Mkt Cap", filters.market_cap!) });
  if (filters.ema_trend)
    badges.push({ key: "ema_trend", label: formatEMATrend(filters.ema_trend) });
  if (filters.price_action)
    badges.push({ key: "price_action", label: formatPriceAction(filters.price_action) });
  if (filters.sector)
    badges.push({ key: "sector", label: `Sector: ${filters.sector}` });
  if (filters.bollinger)
    badges.push({ key: "bollinger", label: formatBollinger(filters.bollinger) });
  if (filters.macd)
    badges.push({ key: "macd", label: formatMACD(filters.macd) });
  if (filters.dividend_yield?.min != null || filters.dividend_yield?.max != null)
    badges.push({ key: "dividend_yield", label: formatRange("Yield %", filters.dividend_yield!) });
  if (filters.beta?.min != null || filters.beta?.max != null)
    badges.push({ key: "beta", label: formatRange("Beta", filters.beta!) });
  if (filters.dividend_frequency)
    badges.push({ key: "dividend_frequency", label: `Div: ${filters.dividend_frequency.charAt(0).toUpperCase() + filters.dividend_frequency.slice(1)}` });
  if (filters.analyst_rating)
    badges.push({ key: "analyst_rating", label: `Rating: ${filters.analyst_rating.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase())}` });

  if (badges.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs text-blue-400/50 font-medium uppercase tracking-wider">Active Filters</p>
      <div className="flex flex-wrap gap-2">
        {badges.map(({ key, label }) => (
          <span
            key={key}
            className={`inline-flex items-center gap-1.5 text-xs border px-2.5 py-1 rounded-full font-medium ${BADGE_COLORS[key] || "bg-blue-900/30 border-blue-700/30 text-blue-300"}`}
          >
            {label}
            {onRemove && (
              <button
                onClick={() => onRemove(key)}
                className="hover:opacity-70 transition-opacity ml-0.5"
                aria-label={`Remove ${label} filter`}
              >
                <X size={11} />
              </button>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
