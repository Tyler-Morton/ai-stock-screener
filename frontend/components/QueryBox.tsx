"use client";

import { useState, useRef, KeyboardEvent } from "react";
import { Search, Sparkles } from "lucide-react";

const EXAMPLE_CHIPS = [
  "Oversold tech stocks with high volume",
  "Breaking out above 200 EMA",
  "Strong momentum with ADX above 25",
  "Cheap stocks near 52-week low",
  "Golden cross with bullish MACD",
  "Healthcare stocks RSI under 35",
];

interface QueryBoxProps {
  onSubmit: (query: string) => void;
  isLoading: boolean;
  initialQuery?: string;
}

export default function QueryBox({ onSubmit, isLoading, initialQuery = "" }: QueryBoxProps) {
  const [query, setQuery] = useState(initialQuery);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleSubmit() {
    const trimmed = query.trim();
    if (!trimmed || isLoading) return;
    onSubmit(trimmed);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  }

  function handleChipClick(chip: string) {
    setQuery(chip);
    textareaRef.current?.focus();
  }

  return (
    <div className="w-full space-y-3">
      {/* Main input */}
      <div className="relative group">
        <div className="absolute inset-0 rounded-xl bg-indigo-600/10 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
        <div className="relative flex gap-0 bg-[#12121a] border border-[#2a2a3d] rounded-xl overflow-hidden focus-within:border-indigo-500/60 transition-colors">
          <div className="flex items-start pt-3.5 pl-4 text-slate-500">
            <Search size={18} />
          </div>
          <textarea
            ref={textareaRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe the stocks you're looking for... e.g. 'Show me oversold tech stocks with RSI under 40 and high volume'"
            rows={3}
            disabled={isLoading}
            className="flex-1 bg-transparent text-white placeholder-slate-600 px-3 py-3.5 resize-none text-sm focus:outline-none disabled:opacity-50"
          />
          <div className="flex items-end p-2.5">
            <button
              onClick={handleSubmit}
              disabled={!query.trim() || isLoading}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles size={14} />
              {isLoading ? "Scanning..." : "Screen"}
            </button>
          </div>
        </div>
      </div>

      {/* Keyboard hint */}
      <p className="text-xs text-slate-600 pl-1">
        Press <kbd className="px-1 py-0.5 bg-[#1a1a26] border border-[#2a2a3d] rounded text-slate-500 font-mono text-xs">⌘ Enter</kbd> to run screen
      </p>

      {/* Example chips */}
      <div className="flex flex-wrap gap-2">
        {EXAMPLE_CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => handleChipClick(chip)}
            disabled={isLoading}
            className="text-xs text-slate-400 border border-[#2a2a3d] hover:border-indigo-500/50 hover:text-indigo-300 bg-[#12121a] hover:bg-indigo-600/5 px-3 py-1.5 rounded-full transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
