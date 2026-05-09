import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClearScreen — AI Stock Screener",
  description:
    "Screen stocks in plain English. Type what you want instead of setting 50 filters.",
  keywords: "stock screener, AI, trading, RSI, momentum, technical analysis",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0a0a0f] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  );
}
