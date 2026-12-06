"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [price, setPrice] = useState("5.00");
  const [supply, setSupply] = useState("100");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select an audio file.");
      return;
    }
    setError(null);
    setBusy(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("artist_name", artist);
    formData.append("supply", supply);
    formData.append("primary_price_cents", Math.round(parseFloat(price) * 100).toString());
    formData.append("terms_version", "v1-2026-12");

    try {
      // Using the API key from your .env for now
      const res = await fetch(`${API_URL}/tracks`, {
        method: "POST",
        headers: {
          "X-API-Key": "GBDKWSdrCZj3IqruZ-Em6CKv289SKiC5gjJvxqRuq6M", // Use your real API key here
        },
        body: formData,
      });

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.detail || "Upload failed");
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-8 md:p-12 max-w-3xl mx-auto">
      <header className="mb-10">
        <h1 className="text-4xl font-black tracking-tight mb-2">Upload Music</h1>
        <p className="text-neutral-400 text-lg">Share your sound with the world and start trading.</p>
      </header>

      <form onSubmit={onSubmit} className="space-y-8">
        {/* Dropzone */}
        <div className="border-2 border-dashed border-neutral-700 rounded-xl p-12 text-center hover:border-emerald-500 transition-colors bg-neutral-900/50">
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="hidden"
            id="file-upload"
          />
          <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-neutral-800 flex items-center justify-center text-2xl">
              🎵
            </div>
            <div>
              <p className="text-lg font-semibold text-white">
                {file ? file.name : "Click to select a track"}
              </p>
              <p className="text-sm text-neutral-500 mt-1">WAV, MP3, or FLAC up to 100MB</p>
            </div>
          </label>
        </div>

        {/* Metadata Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-300">Track Title</label>
            <input
              type="text" required value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
              placeholder="e.g. Midnight Drive"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-300">Artist Name</label>
            <input
              type="text" required value={artist} onChange={(e) => setArtist(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
              placeholder="e.g. Kast256"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-300">Price (CRD)</label>
            <input
              type="number" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-300">Supply (Copies)</label>
            <input
              type="number" required value={supply} onChange={(e) => setSupply(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full bg-emerald-500 text-black font-bold text-lg py-4 rounded-full hover:bg-emerald-400 transition-colors disabled:opacity-50"
        >
          {busy ? "Uploading..." : "Upload & Mint Track"}
        </button>
      </form>
    </div>
  );
}