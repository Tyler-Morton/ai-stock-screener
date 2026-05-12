"use client";

import { useEffect, useRef, useState } from "react";
import { getChartData } from "@/lib/api";
import type { ChartBar } from "@/lib/types";

interface StockChartProps {
  symbol: string;
  height?: number;
}

export default function StockChart({ symbol, height = 220 }: StockChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let chart: any = null;
    let destroyed = false;

    async function init() {
      if (!containerRef.current) return;
      try {
        const { createChart, ColorType, CrosshairMode } = await import("lightweight-charts");
        if (destroyed) return;

        const data = await getChartData(symbol, "6mo", "1d");
        if (destroyed) return;

        if (!data.bars || data.bars.length === 0) {
          setError("No chart data available");
          setLoading(false);
          return;
        }

        chart = createChart(containerRef.current, {
          layout: {
            background: { type: ColorType.Solid, color: "transparent" },
            textColor: "#7ea8d4",
          },
          grid: {
            vertLines: { color: "#122849" },
            horzLines: { color: "#122849" },
          },
          crosshair: { mode: CrosshairMode.Normal },
          rightPriceScale: { borderColor: "#1a3a6b" },
          timeScale: { borderColor: "#1a3a6b", timeVisible: true },
          width: containerRef.current.clientWidth,
          height,
        });

        const candleSeries = chart.addCandlestickSeries({
          upColor: "#4ade80",
          downColor: "#f87171",
          borderUpColor: "#4ade80",
          borderDownColor: "#f87171",
          wickUpColor: "#4ade80",
          wickDownColor: "#f87171",
        });

        candleSeries.setData(
          data.bars.map((b: ChartBar) => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }))
        );

        chart.timeScale().fitContent();
        setLoading(false);

        const handleResize = () => {
          if (containerRef.current && chart) chart.applyOptions({ width: containerRef.current.clientWidth });
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
      } catch {
        if (!destroyed) { setError("Failed to load chart"); setLoading(false); }
      }
    }

    init();
    return () => { destroyed = true; if (chart) chart.remove(); };
  }, [symbol, height]);

  if (error) {
    return (
      <div className="flex items-center justify-center bg-[#0d1f3c] rounded-lg text-blue-400/50 text-sm" style={{ height }}>
        {error}
      </div>
    );
  }

  return (
    <div className="relative rounded-lg overflow-hidden bg-[#081428]" style={{ height }}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-t-blue-500 border-[#1a3a6b] rounded-full animate-spin" />
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
