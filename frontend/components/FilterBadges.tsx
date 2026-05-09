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
  price: "bg-emerald-900/40 border-emerald-700/40 text-emerald-300",
  volume_ratio: "bg-violet-900/40 border-violet-700/40 text-violet-300",
  momentum: "bg-amber-900/40 border-amber-700/40 text-amber-300",
  adx: "bg-orange-900/40 border-orange-700/40 text-orange-300",
  market_cap: "bg-cyan-900/40 border-cyan-700/40 text-cyan-300",
  ema_trend: "bg-indigo-900/40 border-indigo-700/40 text-indigo-300",
  price_action: "bg-pink-900/40 border-pink-700/40 text-pink-300",
  sector: "bg-teal-900/40 border-teal-700/40 text-teal-300",
  bollinger: "bg-purple-900/40 border-purple-700/40 text-purple-300",
  macd: "bg-rose-900/40 border-rose-700/40 text-rose-300",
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

  if (badges.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Active Filters</p>
      <div className="flex flex-wrap gap-2">
        {badges.map(({ key, label }) => (
          <span
            key={key}
            className={`inline-flex items-center gap-1.5 text-xs border px-2.5 py-1 rounded-full font-medium ${BADGE_COLORS[key] || "bg-slate-800 border-slate-600 text-slate-300"}`}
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
