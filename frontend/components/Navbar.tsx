"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getToken, clearToken } from "@/lib/api";
import { BarChart3, LogOut, User } from "lucide-react";

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(!!getToken());
  }, []);

  function handleLogout() {
    clearToken();
    setIsLoggedIn(false);
    window.location.href = "/";
  }

  return (
    <nav className="border-b border-[#1a3a6b] bg-[#081428]/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center group-hover:bg-blue-500 transition-colors">
              <BarChart3 size={15} className="text-white" />
            </div>
            <span className="font-semibold text-white text-sm tracking-tight">
              Clear<span className="text-blue-400">Screen</span>
            </span>
          </Link>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className="text-sm text-blue-300/60 hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-white/5"
                >
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 text-sm text-blue-300/60 hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-white/5"
                >
                  <LogOut size={14} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm text-blue-300/60 hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-white/5"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="text-sm bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-md transition-colors font-medium"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
