import { fetchTrackDetail } from "@/lib/api";
import { BuyButton } from "./buy-button";
import { PlayButton } from "@/components/PlayButton";

export const dynamic = "force-dynamic";

export default async function TrackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trackId = Number(id);
  
  let track;
  try {
    track = await fetchTrackDetail(trackId);
  } catch (e) {
    return <div className="p-12 text-white">Track not found.</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-900/40 via-neutral-950 to-neutral-950">
      {/* Header Section */}
      <header className="p-8 md:p-12 flex flex-col md:flex-row items-end gap-8">
        {/* Large Album Art */}
        <div className="w-56 h-56 md:w-64 md:h-64 shadow-2xl rounded-lg bg-gradient-to-br from-emerald-800 to-black flex items-center justify-center flex-shrink-0 border border-white/10">
          <span className="text-8xl opacity-30 mix-blend-overlay">💿</span>
        </div>
        
        {/* Track Info */}
        <div className="flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">Single / Exclusive Drop</span>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white">{track.title}</h1>
          <div className="flex items-center gap-2 text-neutral-300 font-medium">
            <span className="text-white hover:underline cursor-pointer">{track.artist_name}</span>
            <span>•</span>
            <span>{new Date(track.created_at).getFullYear()}</span>
            <span>•</span>
            <span>{track.copies_minted} copies minted</span>
          </div>
        </div>
      </header>

      {/* Action Buttons */}
      <div className="px-8 md:px-12 flex items-center gap-4 pb-8">
        <div className="w-48 relative z-10">
          <PlayButton track={track} />
          {/* We override the PlayButton CSS to make it visible always for this page */}
          <style>{`
            .relative.z-10 button { opacity: 1 !important; position: relative !important; width: 56px !important; height: 56px !important; bottom: 0 !important; right: 0 !important; }
          `}</style>
        </div>
        <div className="w-48">
          <BuyButton trackId={track.id} priceCents={track.primary_price_cents} />
        </div>
      </div>

      {/* Tracklist Section */}
      <div className="px-8 md:px-12 mt-8">
        <h2 className="text-xl font-bold mb-4 border-b border-neutral-800 pb-2">Tracklist</h2>
        <div className="grid grid-cols-[auto_1fr_auto] gap-4 items-center p-3 rounded-md hover:bg-neutral-900/50 transition-colors group">
          <span className="text-neutral-500 font-mono w-4 text-center">1</span>
          <div className="flex flex-col">
            <span className="text-white font-medium">{track.title}</span>
            <span className="text-sm text-neutral-400">{track.artist_name}</span>
          </div>
          <span className="text-sm font-mono text-emerald-500">{(track.primary_price_cents / 100).toFixed(2)} CRD</span>
        </div>
      </div>
    </div>
  );
}