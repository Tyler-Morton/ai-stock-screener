"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Eye, EyeOff, AlertCircle, Check } from "lucide-react";
import { signup, setToken } from "@/lib/api";

const BENEFITS = [
  "Save your screens for later",
  "Screen 500+ S&P 500 stocks",
  "AI explanations for every match",
];

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) return;
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const data = await signup(email, password);
      setToken(data.access_token);
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.message || "Signup failed. Email may already be in use.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
          <BarChart3 size={17} className="text-white" />
        </div>
        <span className="font-bold text-white text-lg">
          Clear<span className="text-indigo-400">Screen</span>
        </span>
      </Link>

      <div className="w-full max-w-sm">
        <div className="bg-[#12121a] border border-[#2a2a3d] rounded-2xl p-8">
          <h1 className="text-xl font-bold text-white mb-1">Create account</h1>
          <p className="text-slate-500 text-sm mb-4">Free forever. No credit card required.</p>

          {/* Benefits */}
          <div className="space-y-2 mb-6">
            {BENEFITS.map((b) => (
              <div key={b} className="flex items-center gap-2 text-sm text-slate-400">
                <div className="w-4 h-4 rounded-full bg-green-900/40 border border-green-700/30 flex items-center justify-center flex-shrink-0">
                  <Check size={9} className="text-green-400" />
                </div>
                {b}
              </div>
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-950/30 border border-red-800/30 rounded-lg p-3 mb-4">
              <AlertCircle size={15} className="text-red-400 flex-shrink-0" />
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-slate-400 font-medium block mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full bg-[#0a0a0f] border border-[#2a2a3d] rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/60 transition-colors"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 font-medium block mb-1.5">
                Password
                <span className="text-slate-600 ml-1 font-normal">(min 8 chars)</span>
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  className="w-full bg-[#0a0a0f] border border-[#2a2a3d] rounded-lg px-3 py-2.5 pr-10 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400 transition-colors"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition-colors text-sm"
            >
              {isLoading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-indigo-400 hover:text-indigo-300 transition-colors">
              Sign in
            </Link>
          </p>

          <p className="text-center text-xs text-slate-600 mt-3">
            Or{" "}
            <Link href="/dashboard" className="text-slate-400 hover:text-white transition-colors">
              screen stocks without an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
