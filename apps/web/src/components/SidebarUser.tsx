"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getToken, clearToken } from "@/lib/auth";
import { fetchMe, topUpWallet, UserProfile } from "@/lib/api";

export function SidebarUser() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = () => {
    const token = getToken();
    if (token) {
      fetchMe(token)
        .then(setProfile)
        .catch(() => setProfile(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleTopUp() {
    const token = getToken();
    if (!token) return;
    try {
      await topUpWallet(token, 5000); // Add $50.00
      loadProfile();
    } catch (e) {
      alert("Failed to add funds");
    }
  }

  if (loading) return null;

  if (!profile) {
    return (
      <Link href="/login" className="flex items-center gap-3 px-3 py-2 text-sm font-semibold text-neutral-400 hover:text-white transition-colors">
        <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center">👤</div>
        Sign In
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">
            {profile.display_name[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">{profile.display_name}</div>
            <div className="text-xs text-emerald-400 font-mono">
              {(profile.balance_cents / 100).toFixed(2)} CRD
            </div>
          </div>
        </div>
        <button 
          onClick={handleTopUp}
          className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center hover:bg-emerald-500/40 transition-colors font-bold"
          title="Add $50 Test Credits"
        >
          +
        </button>
      </div>
      <button 
        onClick={() => { clearToken(); window.location.reload(); }}
        className="text-left px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-white transition-colors"
      >
        Sign Out
      </button>
    </div>
  );
}