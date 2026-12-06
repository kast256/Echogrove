"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buyTrack } from "@/lib/api";
import { getToken } from "@/lib/auth";

export function BuyButton({ trackId, priceCents }: { trackId: number; priceCents: number }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onClick() {
    setError(null);
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setBusy(true);
    try {
      await buyTrack(trackId, token);
      router.push("/me/copies");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "purchase failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button onClick={onClick} disabled={busy}
        className="w-full py-4 rounded-full border border-emerald-500 text-emerald-400 font-bold uppercase tracking-wider text-sm hover:bg-emerald-500 hover:text-black transition-colors disabled:opacity-50">
        {busy ? "Processing..." : `Own for ${(priceCents / 100).toFixed(2)} CRD`}
      </button>
      {error && <p className="text-red-400 text-xs mt-2 font-medium">{error}</p>}
    </div>
  );
}