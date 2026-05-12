"use client";

import { useState } from "react";
import { Zap, BarChart2 } from "lucide-react";
import type { ScreenResult } from "@/lib/types";
import StockChart from "./StockChart";

interface StockCardProps {
  result: ScreenResult;
  rank: number;
}

function MetricBadge({ label, value, color }: { label: string; value: string; color: "green" | "red" | "blue" | "amber" | "navy" }) {
  const colorMap = {
    green: "bg-green-900/30 border-green-700/30 text-green-400",
    red: "bg-red-900/30 border-red-700/30 text-red-400",
    blue: "bg-blue-900/30 border-blue-700/30 text-blue-300",
    amber: "bg-amber-900/30 border-amber-700/30 text-amber-400",
    navy: "bg-[#122849] border-[#1a3a6b] text-blue-300/70",
  };
  return (
    <div className={`flex flex-col items-center px-3 py-2 rounded-lg border text-center ${colorMap[color]}`}>
      <span className="text-xs opacity-70 font-medium uppercase tracking-wide">{label}</span>
      <span className="text-sm font-semibold mt-0.5">{value}</span>
    </div>
  );
}

export default function StockCard({ result, rank }: StockCardProps) {
  const [showChart, setShowChart] = useState(false);

  const isPositive = result.change_pct >= 0;
  const rsiColor = result.rsi < 30 ? "red" : result.rsi > 70 ? "green" : "blue";
  const volColor = result.volume_ratio > 2 ? "green" : result.volume_ratio > 1.5 ? "amber" : "navy";
  const adxColor = result.adx > 30 ? "green" : result.adx > 20 ? "amber" : "navy";
  const momColor = result.momentum > 0 ? "green" : "red";
  const yieldColor: "green" | "amber" | "navy" = result.dividend_yield >= 5 ? "green" : result.dividend_yield >= 2 ? "amber" : "navy";

  const m = result.metrics;

  return (
    <div className="bg-[#0d1f3c] border border-[#1a3a6b] rounded-xl overflow-hidden animate-slide-up">
      {/* Header */}
      <div className="p-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold flex-shrink-0 mt-0.5">
            #{rank}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-bold text-lg leading-none">{result.symbol}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isPositive ? "bg-green-900/40 text-green-400" : "bg-red-900/40 text-red-400"}`}>
                {isPositive ? "+" : ""}{result.change_pct.toFixed(2)}%
              </span>
            </div>
            <p className="text-blue-200/60 text-sm mt-0.5 line-clamp-1">{result.company}</p>
            <p className="text-blue-400/40 text-xs mt-0.5 capitalize">{result.sector}</p>
          </div>
        </div>

        <div className="text-right flex-shrink-0">
          <p className="text-white font-bold text-xl">${result.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          <div className="flex items-center justify-end gap-1 mt-1">
            <span className="text-xs text-blue-400/40">Score</span>
            <span className="text-xs font-bold text-blue-400">{result.score.toFixed(0)}/100</span>
          </div>
        </div>
      </div>

      {/* AI Explanation */}
      <div className="mx-4 mb-4 p-3 bg-blue-950/40 border border-blue-800/20 rounded-lg">
        <div className="flex items-start gap-2">
          <Zap size={14} className="text-blue-400 mt-0.5 flex-shrink-0" />
          <p className="text-blue-100/80 text-sm leading-relaxed">{result.ai_explanation}</p>
        </div>
      </div>

      {/* Metrics */}
      <div className="px-4 pb-4 grid grid-cols-4 gap-2">
        <MetricBadge label="RSI" value={result.rsi.toFixed(1)} color={rsiColor} />
        <MetricBadge label="Vol Ratio" value={`${result.volume_ratio.toFixed(1)}x`} color={volColor} />
        <MetricBadge label="ADX" value={result.adx.toFixed(1)} color={adxColor} />
        <MetricBadge label="Momentum" value={`${result.momentum > 0 ? "+" : ""}${result.momentum.toFixed(2)}%`} color={momColor} />
        {result.dividend_yield > 0 && (
          <MetricBadge label="Yield" value={`${result.dividend_yield.toFixed(2)}%`} color={yieldColor} />
        )}
        {m.beta != null && (
          <MetricBadge label="Beta" value={m.beta.toFixed(2)} color={m.beta < 0.8 ? "green" : m.beta < 1.2 ? "blue" : "amber"} />
        )}
        {m.analyst_rating && (
          <MetricBadge
            label="Rating"
            value={m.analyst_rating.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase())}
            color={m.analyst_rating.includes("buy") ? "green" : m.analyst_rating === "hold" ? "amber" : "red"}
          />
        )}
      </div>

      {/* Extended metrics */}
      <div className="px-4 pb-4">
        <div className="grid grid-cols-3 gap-x-4 gap-y-1 text-xs text-blue-400/50">
          <span>EMA50 dist: <span className={m.ema50_dist_pct >= 0 ? "text-green-400" : "text-red-400"}>{m.ema50_dist_pct > 0 ? "+" : ""}{m.ema50_dist_pct.toFixed(1)}%</span></span>
          <span>EMA200 dist: <span className={m.ema200_dist_pct >= 0 ? "text-green-400" : "text-red-400"}>{m.ema200_dist_pct > 0 ? "+" : ""}{m.ema200_dist_pct.toFixed(1)}%</span></span>
          <span>52W High: <span className="text-blue-300/60">{m.high_52w_dist_pct.toFixed(1)}%</span></span>
          <span>MACD: <span className={m.macd_hist >= 0 ? "text-green-400" : "text-red-400"}>{m.macd_hist.toFixed(3)}</span></span>
          <span>BB Upper: <span className="text-blue-300/60">${m.bb_upper.toFixed(2)}</span></span>
          <span>ATR: <span className="text-blue-300/60">${m.atr.toFixed(2)}</span></span>
          {m.dividend_frequency && (
            <span>Div Freq: <span className="text-blue-300/60 capitalize">{m.dividend_frequency}</span></span>
          )}
        </div>
      </div>

      {/* Chart toggle */}
      <div className="border-t border-[#1a3a6b]">
        <button
          onClick={() => setShowChart((v) => !v)}
          className="w-full flex items-center justify-center gap-2 py-2.5 text-xs text-blue-400/50 hover:text-blue-300 hover:bg-blue-600/5 transition-colors"
        >
          <BarChart2 size={13} />
          {showChart ? "Hide Chart" : "Show 6-Month Chart"}
        </button>
        {showChart && (
          <div className="p-3 pt-0">
            <StockChart symbol={result.symbol} height={220} />
          </div>
        )}
      </div>
    </div>
  );
}
