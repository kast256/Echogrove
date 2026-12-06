"use client";

import { useState } from "react";
import Link from "next/link";

export function TopNav() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <header className="sticky top-0 z-40 bg-neutral-950/80 backdrop-blur-md px-8 py-4 flex items-center justify-between border-b border-neutral-900/50">
      {/* Search Bar */}
      <div className="relative w-full max-w-md">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
        </svg>
        <input
          type="text"
          placeholder="What do you want to listen to?"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-neutral-900 border border-neutral-800 rounded-full py-2 pl-10 pr-4 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500 transition-colors"
        />
      </div>

      {/* Right Side (Profile / Auth) */}
      <div className="flex items-center gap-4">
        <Link href="/upload" className="text-sm font-semibold text-neutral-400 hover:text-white transition-colors">
          Upload Music
        </Link>
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-600 to-emerald-900 flex items-center justify-center border border-emerald-500/30">
          <span className="text-xs font-bold text-white">K</span>
        </div>
      </div>
    </header>
  );
}