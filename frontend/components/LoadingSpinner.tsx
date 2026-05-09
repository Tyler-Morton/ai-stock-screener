"use client";

interface LoadingSpinnerProps {
  message?: string;
  submessage?: string;
}

export default function LoadingSpinner({
  message = "Scanning 500+ stocks...",
  submessage = "This takes 15–30 seconds on first run",
}: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-5">
      {/* Animated rings */}
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-2 border-indigo-600/20" />
        <div className="absolute inset-0 rounded-full border-2 border-t-indigo-500 animate-spin" />
        <div className="absolute inset-2 rounded-full border-2 border-t-indigo-400/60 animate-spin [animation-duration:1.5s] [animation-direction:reverse]" />
      </div>

      <div className="text-center">
        <p className="text-white font-medium">{message}</p>
        <p className="text-slate-500 text-sm mt-1">{submessage}</p>
      </div>

      {/* Progress dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}
