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
  { key: "score", label: "Score", align: "right" },
];

function colorForRSI(rsi: number) {
  if (rsi < 30) return "text-red-400";
  if (rsi > 70) return "text-green-400";
  return "text-slate-300";
}

function colorForChange(v: number) {
  return v >= 0 ? "text-green-400" : "text-red-400";
}

function colorForVol(v: number) {
  if (v > 2) return "text-green-400";
  if (v > 1.5) return "text-amber-400";
  return "text-slate-300";
}

function colorForADX(v: number) {
  if (v > 30) return "text-green-400";
  if (v > 20) return "text-amber-400";
  return "text-slate-400";
}

function colorForScore(v: number) {
  if (v >= 75) return "text-indigo-300 font-bold";
  if (v >= 60) return "text-indigo-400";
  return "text-slate-400";
}

export default function ResultsTable({ results, totalMatched, totalScreened, timeMs }: ResultsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const sorted = [...results].sort((a, b) => {
    const av = a[sortKey] as number | string;
    const bv = b[sortKey] as number | string;
    if (typeof av === "string" && typeof bv === "string") {
      return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    }
    return sortDir === "asc" ? (av as number) - (bv as number) : (bv as number) - (av as number);
  });

  return (
    <div className="space-y-3">
      {/* Summary bar */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          <span className="text-white font-medium">{totalMatched}</span> matches from{" "}
          <span className="text-slate-400">{totalScreened}</span> stocks screened
        </span>
        <span>{(timeMs / 1000).toFixed(1)}s</span>
      </div>

      {/* Table (desktop) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#2a2a3d]">
        <table className="cs-table w-full text-sm">
          <thead>
            <tr className="border-b border-[#2a2a3d] bg-[#12121a]">
              <th className="w-8 px-3 py-3" />
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className={`px-4 py-3 font-medium text-slate-400 hover:text-white cursor-pointer select-none transition-colors ${col.align === "right" ? "text-right" : "text-left"}`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {sortKey === col.key ? (
                      sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                    ) : null}
                  </span>
                </th>
              ))}
              <th className="px-4 py-3 text-left font-medium text-slate-400">Match Reason</th>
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
                    className={`border-b border-[#1a1a26] cursor-pointer transition-colors ${isExpanded ? "bg-indigo-950/20" : "hover:bg-white/2"}`}
                  >
                    <td className="px-3 py-3 text-slate-600">
                      <ChevronRight
                        size={14}
                        className={`transition-transform ${isExpanded ? "rotate-90 text-indigo-400" : ""}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <span className="text-white font-semibold">{r.symbol}</span>
                        <p className="text-slate-500 text-xs line-clamp-1">{r.company}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-200 font-mono">
                      ${r.price.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForChange(r.change_pct)}`}>
                      {r.change_pct >= 0 ? "+" : ""}{r.change_pct.toFixed(2)}%
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForRSI(r.rsi)}`}>
                      {r.rsi.toFixed(1)}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForVol(r.volume_ratio)}`}>
                      {r.volume_ratio.toFixed(1)}x
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForADX(r.adx)}`}>
                      {r.adx.toFixed(1)}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono ${colorForScore(r.score)}`}>
                      {r.score.toFixed(0)}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                        {r.ai_explanation}
                      </p>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr key={`${r.symbol}-expanded`} className="bg-[#0d0d16]">
                      <td colSpan={9} className="px-4 py-4">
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
