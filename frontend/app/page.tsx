"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BarChart3, Zap, Search, TrendingUp, ArrowRight, Shield, Clock, Brain } from "lucide-react";
import Navbar from "@/components/Navbar";

const CYCLING_QUERIES = [
  "Show me oversold tech stocks with high volume",
  "Find momentum stocks breaking above 200 day moving average",
  "What S&P 500 stocks have strong ADX and RSI under 50",
  "Healthcare stocks near 52-week lows with recovering momentum",
  "Golden cross setups with bullish MACD in finance sector",
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: "Type in plain English",
    desc: "Describe exactly what you want — oversold, breaking out, high volume, strong trend. No need to learn filter syntax.",
  },
  {
    icon: Brain,
    title: "AI parses your intent",
    desc: "Claude understands your query and maps it to precise technical indicators: RSI, EMA, MACD, ADX, Volume, Bollinger Bands, and more.",
  },
  {
    icon: Zap,
    title: "Get ranked results with explanations",
    desc: "Every matching stock is scored and explained in plain English. Know exactly why each stock matches before you trade.",
  },
];

const SAMPLE_RESULTS = [
  { symbol: "NVDA", price: "$124.50", rsi: "34", vol: "2.3x", score: "91", reason: "RSI at 34 in oversold territory. Volume is 2.3× average — institutional accumulation signal. Price holding above 200-day EMA support at $118." },
  { symbol: "AMD", price: "$178.20", rsi: "37", vol: "1.9x", score: "84", reason: "Deeply oversold with RSI at 37. Heavy volume on the bounce suggests smart money buying the dip near key support." },
  { symbol: "AVGO", price: "$1,342", rsi: "39", vol: "1.7x", score: "78", reason: "RSI approaching oversold at 39 with above-average volume confirming the move. ADX at 28 shows trend remains intact." },
];

export default function LandingPage() {
  const [cycleIndex, setCycleIndex] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [charIndex, setCharIndex] = useState(0);

  useEffect(() => {
    const target = CYCLING_QUERIES[cycleIndex];
    if (charIndex < target.length) {
      const timeout = setTimeout(() => {
        setDisplayText(target.slice(0, charIndex + 1));
        setCharIndex((c) => c + 1);
      }, 35);
      return () => clearTimeout(timeout);
    } else {
      const timeout = setTimeout(() => {
        setCycleIndex((i) => (i + 1) % CYCLING_QUERIES.length);
        setCharIndex(0);
        setDisplayText("");
      }, 2500);
      return () => clearTimeout(timeout);
    }
  }, [cycleIndex, charIndex]);

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden pt-20 pb-24 px-4">
        {/* Background glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[50%] -translate-x-1/2 w-[800px] h-[600px] bg-indigo-600/8 rounded-full blur-[100px]" />
          <div className="absolute top-[30%] left-[20%] w-[400px] h-[400px] bg-violet-600/5 rounded-full blur-[80px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-xs text-indigo-400 border border-indigo-500/20 bg-indigo-500/5 rounded-full px-3 py-1.5 mb-6">
            <Zap size={11} />
            Powered by Claude AI · Real-time S&P 500 data
          </div>

          <h1 className="text-5xl sm:text-6xl font-bold text-white leading-[1.1] mb-5 tracking-tight">
            Screen stocks in
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">
              plain English
            </span>
          </h1>

          <p className="text-lg text-slate-400 max-w-xl mx-auto mb-10 leading-relaxed">
            Type what you want instead of setting 50 filters. AI finds the matches
            and explains exactly why each stock qualifies.
          </p>

          {/* Typewriter demo */}
          <div className="relative max-w-2xl mx-auto mb-8">
            <div className="bg-[#12121a] border border-[#2a2a3d] rounded-xl px-5 py-4 text-left">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
                <span className="ml-2 text-xs text-slate-600">ClearScreen</span>
              </div>
              <div className="flex items-center gap-2">
                <Search size={16} className="text-slate-600 flex-shrink-0" />
                <span className="text-slate-300 text-sm min-h-[20px]">
                  {displayText}
                  <span className="inline-block w-0.5 h-4 bg-indigo-400 animate-pulse ml-0.5 -mb-0.5" />
                </span>
              </div>
            </div>

            {/* Sample results preview */}
            <div className="mt-3 space-y-2">
              {SAMPLE_RESULTS.map((r, i) => (
                <div
                  key={r.symbol}
                  className="bg-[#12121a] border border-[#2a2a3d] rounded-lg px-4 py-3 flex items-start gap-3 text-left"
                  style={{ opacity: 1 - i * 0.15 }}
                >
                  <div className="w-10 h-10 rounded-lg bg-indigo-600/10 border border-indigo-500/10 flex items-center justify-center text-indigo-300 text-xs font-bold flex-shrink-0">
                    {r.symbol.slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-white font-semibold text-sm">{r.symbol}</span>
                      <span className="text-slate-500 text-xs">{r.price}</span>
                      <span className="text-xs text-blue-400">RSI {r.rsi}</span>
                      <span className="text-xs text-violet-400">Vol {r.vol}</span>
                      <span className="ml-auto text-xs text-indigo-400 font-medium">{r.score}/100</span>
                    </div>
                    <p className="text-slate-500 text-xs mt-1 line-clamp-2 leading-relaxed">{r.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition-colors text-sm"
            >
              Start Screening Free
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/signup"
              className="text-sm text-slate-400 hover:text-white transition-colors px-4 py-3"
            >
              Create account to save screens
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4 border-t border-[#1a1a26]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">How it works</h2>
            <p className="text-slate-500">Three steps from idea to trade candidate</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={i} className="bg-[#12121a] border border-[#2a2a3d] rounded-xl p-6">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center mb-4">
                    <Icon size={18} className="text-indigo-400" />
                  </div>
                  <div className="text-xs text-indigo-500 font-medium mb-2 uppercase tracking-wider">Step {i + 1}</div>
                  <h3 className="text-white font-semibold mb-2">{step.title}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features vs Finviz */}
      <section className="py-20 px-4 border-t border-[#1a1a26]">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">Better than traditional screeners</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              ["Traditional screeners", "ClearScreen"],
              ["Set 20+ manual filters", "Type one sentence"],
              ["See raw numbers only", "Get AI explanations"],
              ["Learn filter syntax", "Use plain English"],
              ["No ranking of results", "Scored by match quality"],
              ["Static filter UI", "Dynamic query understanding"],
            ].map(([old, newf], i) => (
              i === 0 ? (
                <div key={i} className="contents">
                  <div className="bg-red-950/20 border border-red-900/20 rounded-lg p-3 text-center text-red-400 text-sm font-semibold">{old}</div>
                  <div className="bg-green-950/20 border border-green-900/20 rounded-lg p-3 text-center text-green-400 text-sm font-semibold">{newf}</div>
                </div>
              ) : (
                <div key={i} className="contents">
                  <div className="bg-[#12121a] border border-[#2a2a3d] rounded-lg p-3 text-center text-slate-500 text-sm line-through">{old}</div>
                  <div className="bg-[#12121a] border border-indigo-900/20 rounded-lg p-3 text-center text-slate-300 text-sm">{newf}</div>
                </div>
              )
            ))}
          </div>
        </div>
      </section>

      {/* Disclaimer */}
      <div className="border-t border-[#1a1a26] px-4 py-4 text-center">
        <p className="text-xs text-slate-600 max-w-2xl mx-auto">
          <Shield size={11} className="inline mr-1.5 mb-0.5" />
          ClearScreen is for informational purposes only and does not constitute financial advice. Always do your own research before investing. Stock data is delayed ~15 minutes.
        </p>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#1a1a26] px-4 py-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center">
              <BarChart3 size={13} className="text-white" />
            </div>
            <span className="text-slate-400 text-sm font-medium">ClearScreen</span>
          </div>
          <p className="text-slate-600 text-xs">Built with Next.js, FastAPI, and Claude AI</p>
        </div>
      </footer>
    </div>
  );
}
