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
      <div className="relative group">
        <div className="absolute inset-0 rounded-xl bg-blue-600/10 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
        <div className="relative flex gap-0 bg-[#0d1f3c] border border-[#1a3a6b] rounded-xl overflow-hidden focus-within:border-blue-500/60 transition-colors">
          <div className="flex items-start pt-3.5 pl-4 text-blue-600/60">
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
            className="flex-1 bg-transparent text-white placeholder-blue-600/40 px-3 py-3.5 resize-none text-sm focus:outline-none disabled:opacity-50"
          />
          <div className="flex items-end p-2.5">
            <button
              onClick={handleSubmit}
              disabled={!query.trim() || isLoading}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles size={14} />
              {isLoading ? "Scanning..." : "Screen"}
            </button>
          </div>
        </div>
      </div>

      <p className="text-xs text-blue-400/40 pl-1">
        Press <kbd className="px-1 py-0.5 bg-[#122849] border border-[#1a3a6b] rounded text-blue-400/50 font-mono text-xs">⌘ Enter</kbd> to run screen
      </p>

      <div className="flex flex-wrap gap-2">
        {EXAMPLE_CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => handleChipClick(chip)}
            disabled={isLoading}
            className="text-xs text-blue-300/60 border border-[#1a3a6b] hover:border-blue-500/50 hover:text-blue-300 bg-[#0d1f3c] hover:bg-blue-600/8 px-3 py-1.5 rounded-full transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
