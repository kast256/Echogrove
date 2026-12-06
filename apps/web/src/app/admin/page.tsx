"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

type PendingTrack = {
  id: number;
  title: string;
  artist_name: string;
  supply: number;
  primary_price_cents: number;
};

export default function AdminPage() {
  const [tracks, setTracks] = useState<PendingTrack[]>([]);
  const [loading, setLoading] = useState(true);

  // You would normally store this securely, but for now we use your API key
  const MOD_KEY = "jgftEp0Aj5D7irF3b_QKqoV5cYMZEHxDAzs4p7VBjb4";

  async function fetchPending() {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/tracks/admin/pending`, {
        headers: { "X-Moderator-Key": MOD_KEY },
      });
      if (res.ok) setTracks(await res.json());
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchPending();
  }, []);

  async function activate(id: number) {
    try {
      const res = await fetch(`${API_URL}/tracks/${id}/activate`, {
        method: "POST",
        headers: { "X-Moderator-Key": MOD_KEY },
      });
      if (res.ok) {
        setTracks((prev) => prev.filter((t) => t.id !== id));
        alert("Track activated and minted!");
      } else {
        const err = await res.json();
        alert(`Error: ${err.detail}`);
      }
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="p-8 md:p-12 max-w-5xl mx-auto">
      <header className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight mb-2">Admin Moderation</h1>
          <p className="text-neutral-400 text-lg">Review and activate pending uploads.</p>
        </div>
        <button onClick={fetchPending} className="text-sm bg-neutral-800 px-4 py-2 rounded-lg hover:bg-neutral-700">
          Refresh
        </button>
      </header>

      {loading ? (
        <p className="text-neutral-400">Loading...</p>
      ) : tracks.length === 0 ? (
        <div className="bg-neutral-900 p-8 rounded-xl border border-neutral-800 text-center">
          <p className="text-neutral-400">No pending tracks to review.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {tracks.map((t) => (
            <li key={t.id} className="bg-neutral-900 border border-neutral-800 p-6 rounded-xl flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">{t.title}</h3>
                <p className="text-neutral-400">{t.artist_name}</p>
                <p className="text-sm text-neutral-500 mt-2">
                  {t.supply} copies @ {(t.primary_price_cents / 100).toFixed(2)} CRD
                </p>
              </div>
              <button
                onClick={() => activate(t.id)}
                className="bg-emerald-500 text-black font-bold py-2 px-6 rounded-full hover:bg-emerald-400 transition-colors"
              >
                Activate & Mint
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}