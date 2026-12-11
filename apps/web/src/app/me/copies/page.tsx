"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getToken } from "@/lib/auth";
import { fetchMyCopies, listCopyForSale, OwnedCopy } from "@/lib/api";

export default function MyCopiesPage() {
  const [copies, setCopies] = useState<OwnedCopy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCopy, setSelectedCopy] = useState<OwnedCopy | null>(null);
  const [price, setPrice] = useState("5.00");
  const [busy, setBusy] = useState(false);

  async function loadData() {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setCopies(await fetchMyCopies(token));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleList() {
    const token = getToken();
    if (!token || !selectedCopy) return;
    setBusy(true);
    try {
      await listCopyForSale(token, selectedCopy.copy_id, Math.round(parseFloat(price) * 100));
      alert("Track listed for sale on the secondary market!");
      setSelectedCopy(null);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to list");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="p-12 text-white">Loading...</div>;

  return (
    <main className="p-8 md:p-12">
      <header className="mb-10">
        <h1 className="text-4xl font-bold tracking-tight">My Collection</h1>
        <p className="text-neutral-400 mt-2 text-lg">The music you own on EchoGrove.</p>
      </header>

      {copies.length === 0 ? (
        <div className="bg-neutral-900 p-8 rounded-xl border border-neutral-800 text-center">
          <p className="text-neutral-400">You do not own any copies yet.</p>
          <Link href="/" className="inline-block mt-4 text-emerald-500 hover:underline">
            Explore the store
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {copies.map((c) => (
            <li key={c.copy_id} className="bg-neutral-900 p-4 rounded-xl border border-neutral-800 relative group">
               <div className="aspect-square bg-gradient-to-br from-emerald-900 to-neutral-800 rounded-lg mb-4 flex items-center justify-center">
                 <span className="text-3xl opacity-50">💿</span>
               </div>
               <h3 className="font-semibold text-white truncate">{c.title}</h3>
               <p className="text-sm text-neutral-400 truncate">{c.artist_name}</p>
               <p className="text-xs text-emerald-500 font-mono mt-2">COPY #{c.copy_id}</p>
               
               <button 
                 onClick={() => setSelectedCopy(c)}
                 className="mt-4 w-full py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm font-semibold transition-colors"
               >
                 Sell this Copy
               </button>
            </li>
          ))}
        </ul>
      )}

      {/* Sell Modal */}
      {selectedCopy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-2xl font-black mb-2 text-white">List for Resale</h2>
            <p className="text-neutral-400 mb-6">Set your price for "{selectedCopy.title}". The artist will earn a 10% royalty on this sale.</p>
            
            <label className="block text-sm font-medium text-neutral-300 mb-2">Price (CRD)</label>
            <input
              type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500 mb-6"
            />

            <div className="flex gap-4">
              <button 
                onClick={() => setSelectedCopy(null)}
                className="flex-1 py-3 rounded-full font-bold text-neutral-400 bg-neutral-800 hover:bg-neutral-700"
              >
                Cancel
              </button>
              <button 
                onClick={handleList}
                disabled={busy}
                className="flex-1 py-3 rounded-full font-bold text-black bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50"
              >
                {busy ? "Listing..." : "List for Sale"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}