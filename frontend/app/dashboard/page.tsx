"use client";

import { useState, useCallback } from "react";
import { BookmarkPlus, BookmarkCheck, Shield, AlertCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import QueryBox from "@/components/QueryBox";
import FilterBadges from "@/components/FilterBadges";
import ResultsTable from "@/components/ResultsTable";
import LoadingSpinner from "@/components/LoadingSpinner";
import { screenStocks, saveScreen, getToken } from "@/lib/api";
import type { ScreenResponse, ParsedFilters } from "@/lib/types";

export default function DashboardPage() {
  const [response, setResponse] = useState<ScreenResponse | null>(null);
  const [filters, setFilters] = useState<ParsedFilters>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentQuery, setCurrentQuery] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  const handleScreen = useCallback(async (query: string) => {
    setIsLoading(true);
    setError(null);
    setResponse(null);
    setIsSaved(false);
    setCurrentQuery(query);

    try {
      const data = await screenStocks(query);
      setResponse(data);
      setFilters(data.filters || {});
    } catch (e: any) {
      setError(e.message || "Screening failed. Make sure the backend is running.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  function handleRemoveFilter(key: keyof ParsedFilters) {
    setFilters((prev) => ({ ...prev, [key]: null }));
  }

  async function handleSave() {
    if (!getToken()) {
      window.location.href = "/login";
      return;
    }
    if (!response || saveLoading) return;
    setSaveLoading(true);
    try {
      await saveScreen(currentQuery, filters, response.results.length);
      setIsSaved(true);
    } catch (e: any) {
      setError(e.message || "Failed to save screen");
    } finally {
      setSaveLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-1">Stock Screener</h1>
          <p className="text-slate-500 text-sm">
            Describe what you're looking for in plain English. AI does the rest.
          </p>
        </div>

        {/* Query Box */}
        <div className="mb-6">
          <QueryBox onSubmit={handleScreen} isLoading={isLoading} initialQuery={currentQuery} />
        </div>

        {/* Filter badges */}
        {Object.values(filters).some((v) => v != null) && !isLoading && (
          <div className="mb-6">
            <FilterBadges filters={filters} onRemove={handleRemoveFilter} />
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <LoadingSpinner
            message="Scanning 500+ stocks..."
            submessage="Fetching data, computing indicators, ranking matches"
          />
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 bg-red-950/30 border border-red-800/30 rounded-xl p-4 mb-6">
            <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 font-medium text-sm">Screening failed</p>
              <p className="text-red-400/70 text-xs mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {response && !isLoading && (
          <div className="space-y-4">
            {/* Results header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-white font-semibold">
                  {response.results.length > 0
                    ? `Top ${response.results.length} Matches`
                    : "No matches found"}
                </h2>
                {response.filters.explanation && (
                  <p className="text-slate-500 text-sm mt-0.5">{response.filters.explanation}</p>
                )}
              </div>

              {response.results.length > 0 && (
                <button
                  onClick={handleSave}
                  disabled={saveLoading || isSaved}
                  className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg border transition-colors ${
                    isSaved
                      ? "border-green-700/40 text-green-400 bg-green-900/20"
                      : "border-[#2a2a3d] text-slate-400 hover:text-white hover:border-indigo-500/40 hover:bg-indigo-600/5"
                  } disabled:opacity-50`}
                >
                  {isSaved ? <BookmarkCheck size={14} /> : <BookmarkPlus size={14} />}
                  {isSaved ? "Saved" : "Save Screen"}
                </button>
              )}
            </div>

            {response.results.length === 0 ? (
              <div className="bg-[#12121a] border border-[#2a2a3d] rounded-xl p-12 text-center">
                <p className="text-slate-400 mb-2">No stocks matched your criteria</p>
                <p className="text-slate-600 text-sm">
                  Try relaxing your filters — for example, increase the RSI threshold or lower the minimum ADX.
                </p>
              </div>
            ) : (
              <ResultsTable
                results={response.results}
                totalMatched={response.total_matched}
                totalScreened={response.total_screened}
                timeMs={response.screen_time_ms}
              />
            )}
          </div>
        )}

        {/* Empty state */}
        {!response && !isLoading && !error && (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/10 mb-4">
              <svg className="w-7 h-7 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <p className="text-slate-400 mb-1 font-medium">Ready to screen</p>
            <p className="text-slate-600 text-sm">Type a query above to scan 500+ stocks</p>
          </div>
        )}
      </main>

      {/* Disclaimer */}
      <div className="border-t border-[#1a1a26] px-4 py-3 mt-8">
        <p className="text-center text-xs text-slate-600">
          <Shield size={10} className="inline mr-1.5 mb-0.5" />
          ClearScreen is for informational purposes only and does not constitute financial advice. Always do your own research before investing.
        </p>
      </div>
    </div>
  );
}
