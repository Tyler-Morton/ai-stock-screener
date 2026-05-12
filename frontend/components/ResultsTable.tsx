"use client";

import { useState } from "react";
import { ChevronUp, ChevronDown, ChevronRight } from "lucide-react";
import type { ScreenResult, SortKey, SortDirection } from "@/lib/types";
import StockCard from "./StockCard";

interface ResultsTableProps {
  results: ScreenResult[];
  totalMatched: number;
  totalScreened: number;
  timeMs: number;
}

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "symbol", label: "Symbol" },
  { key: "price", label: "Price", align: "right" },
  { key: "change_pct", label: "Chg%", align: "right" },
  { key: "rsi", label: "RSI", align: "right" },
  { key: "volume_ratio", label: "Vol", align: "right" },
  { key: "adx", label: "ADX", align: "right" },
  { key: "dividend_yield", label: "Yield", align: "right" },
  { key: "score", label: "Score", align: "right" },
];

function colorForRSI(rsi: number) {
  if (rsi < 30) return "text-red-400";
  if (rsi > 70) return "text-green-400";
  return "text-blue-200/80";
}
function colorForChange(v: number) { return v >= 0 ? "text-green-400" : "text-red-400"; }
function colorForVol(v: number) {
  if (v > 2) return "text-green-400";
  if (v > 1.5) return "text-amber-400";
  return "text-blue-200/80";
}
function colorForADX(v: number) {
  if (v > 30) return "text-green-400";
  if (v > 20) return "text-amber-400";
  return "text-blue-300/60";
}
function colorForScore(v: number) {
  if (v >= 75) return "text-blue-300 font-bold";
  if (v >= 60) return "text-blue-400";
  return "text-blue-400/60";
}
function colorForYield(v: number) {
  if (v >= 5) return "text-green-400";
  if (v >= 2) return "text-amber-400";
  if (v > 0) return "text-blue-200/80";
  return "text-blue-400/30";
}

export default function ResultsTable({ results, totalMatched, totalScreened, timeMs }: ResultsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);

  function handleSort(key: SortKey) {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  }

  const sorted = [...results].sort((a, b) => {
    const av = a[sortKey] as number | string;
    const bv = b[sortKey] as number | string;
    if (typeof av === "string" && typeof bv === "string")
      return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    return sortDir === "asc" ? (av as number) - (bv as number) : (bv as number) - (av as number);
  });

  return (
    <div className="space-y-3">
      {/* Summary bar */}
      <div className="flex items-center justify-between text-xs text-blue-400/50">
        <span>
          <span className="text-white font-medium">{totalMatched}</span> matches from{" "}
          <span className="text-blue-300/60">{totalScreened}</span> stocks screened
        </span>
        <span>{(timeMs / 1000).toFixed(1)}s</span>
      </div>

      {/* Table (desktop) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#1a3a6b]">
        <table className="cs-table w-full text-sm">
          <thead>
            <tr className="border-b border-[#1a3a6b] bg-[#0d1f3c]">
              <th className="w-8 px-3 py-3" />
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className={`px-4 py-3 font-medium text-blue-300/60 hover:text-white cursor-pointer select-none transition-colors ${col.align === "right" ? "text-right" : "text-left"}`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {sortKey === col.key ? (sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : null}
                  </span>
                </th>
              ))}
              <th className="px-4 py-3 text-left font-medium text-blue-300/60">Match Reason</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => {
              const isExpanded = expandedSymbol === r.symbol;
              return (
                <>
                  <tr
                    key={r.symbol}
                    onClick={() => setExpandedSymbol(isExpanded ? null : r.symbol)}
                    className={`border-b border-[#122849] cursor-pointer transition-colors ${isExpanded ? "bg-blue-950/30" : "hover:bg-blue-900/10"}`}
                  >
                    <td className="px-3 py-3 text-blue-600/40">
                      <ChevronRight size={14} className={`transition-transform ${isExpanded ? "rotate-90 text-blue-400" : ""}`} />
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <span className="text-white font-semibold">{r.symbol}</span>
                        <p className="text-blue-300/50 text-xs line-clamp-1">{r.company}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-blue-100 font-mono">
                      ${r.price.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForChange(r.change_pct)}`}>
                      {r.change_pct >= 0 ? "+" : ""}{r.change_pct.toFixed(2)}%
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForRSI(r.rsi)}`}>{r.rsi.toFixed(1)}</td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForVol(r.volume_ratio)}`}>{r.volume_ratio.toFixed(1)}x</td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForADX(r.adx)}`}>{r.adx.toFixed(1)}</td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForYield(r.dividend_yield)}`}>
                      {r.dividend_yield > 0 ? `${r.dividend_yield.toFixed(2)}%` : "—"}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForScore(r.score)}`}>{r.score.toFixed(0)}</td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="text-blue-200/50 text-xs line-clamp-2 leading-relaxed">{r.ai_explanation}</p>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr key={`${r.symbol}-expanded`} className="bg-[#081428]">
                      <td colSpan={10} className="px-4 py-4">
                        <StockCard result={r} rank={i + 1} />
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Cards (mobile) */}
      <div className="md:hidden space-y-3">
        {sorted.map((r, i) => (
          <StockCard key={r.symbol} result={r} rank={i + 1} />
        ))}
      </div>
    </div>
  );
}
