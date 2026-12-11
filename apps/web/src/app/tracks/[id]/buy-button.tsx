"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buyTrack } from "@/lib/api";
import { getToken } from "@/lib/auth";

export function BuyButton({ trackId, priceCents }: { trackId: number; priceCents: number }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showModal, setShowModal] = useState(false);

  async function confirmPurchase() {
    setError(null);
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setBusy(true);
    try {
      await buyTrack(trackId, token);
      setShowModal(false);
      router.push("/me/copies");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "purchase failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button onClick={() => setShowModal(true)}
        className="w-full py-4 rounded-full border border-emerald-500 text-emerald-400 font-bold uppercase tracking-wider text-sm hover:bg-emerald-500 hover:text-black transition-colors disabled:opacity-50">
        Own for {(priceCents / 100).toFixed(2)} CRD
      </button>

      {/* Checkout Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-3xl font-black mb-2 text-white">Checkout</h2>
            <p className="text-neutral-400 mb-8">You are about to purchase a digital copy of this track.</p>
            
            <div className="flex justify-between items-center py-4 border-y border-neutral-800 mb-6">
              <span className="text-neutral-300">Price</span>
              <span className="text-2xl font-mono text-emerald-400">{(priceCents / 100).toFixed(2)} CRD</span>
            </div>

            {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

            <div className="flex gap-4">
              <button 
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 rounded-full font-bold text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmPurchase}
                disabled={busy}
                className="flex-1 py-3 rounded-full font-bold text-black bg-emerald-500 hover:bg-emerald-400 transition-colors disabled:opacity-50"
              >
                {busy ? "Processing..." : "Confirm Purchase"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}