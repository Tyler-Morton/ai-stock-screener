"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Eye, EyeOff, AlertCircle } from "lucide-react";
import { login, setToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await login(email, password);
      setToken(data.access_token);
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#081428] flex flex-col items-center justify-center px-4">
      <Link href="/" className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
          <BarChart3 size={17} className="text-white" />
        </div>
        <span className="font-bold text-white text-lg">
          Clear<span className="text-blue-400">Screen</span>
        </span>
      </Link>

      <div className="w-full max-w-sm">
        <div className="bg-[#0d1f3c] border border-[#1a3a6b] rounded-2xl p-8">
          <h1 className="text-xl font-bold text-white mb-1">Welcome back</h1>
          <p className="text-blue-300/60 text-sm mb-6">Sign in to access your saved screens</p>

          {error && (
            <div className="flex items-center gap-2 bg-red-950/30 border border-red-800/30 rounded-lg p-3 mb-4">
              <AlertCircle size={15} className="text-red-400 flex-shrink-0" />
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-blue-300/60 font-medium block mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full bg-[#081428] border border-[#1a3a6b] rounded-lg px-3 py-2.5 text-sm text-white placeholder-blue-600/40 focus:outline-none focus:border-blue-500/60 transition-colors"
              />
            </div>

            <div>
              <label className="text-xs text-blue-300/60 font-medium block mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-[#081428] border border-[#1a3a6b] rounded-lg px-3 py-2.5 pr-10 text-sm text-white placeholder-blue-600/40 focus:outline-none focus:border-blue-500/60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-600/60 hover:text-blue-400 transition-colors"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition-colors text-sm"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-blue-300/50 mt-6">
            No account?{" "}
            <Link href="/signup" className="text-blue-400 hover:text-blue-300 transition-colors">
              Sign up free
            </Link>
          </p>

          <div className="mt-4 pt-4 border-t border-[#1a3a6b]">
            <p className="text-center text-xs text-blue-400/40">
              Or{" "}
              <Link href="/dashboard" className="text-blue-300/60 hover:text-white transition-colors">
                continue without account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
