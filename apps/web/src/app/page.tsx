import Link from "next/link";
import { fetchTracks, Track } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";

export const dynamic = "force-dynamic";

function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

export default async function Home() {
  let tracks: Track[] = [];
  try {
    tracks = await fetchTracks();
  } catch (e) {
    console.error(e);
  }

  return (
    <div className="p-8 md:p-12">
      {/* Hero Banner */}
      <div className="relative w-full h-[400px] mb-12 rounded-xl overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-900 to-neutral-900 opacity-80"></div>
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center mix-blend-overlay"></div>
        <div className="relative h-full flex flex-col justify-end p-8 md:p-12 z-10">
          <span className="text-emerald-400 font-bold tracking-widest text-sm uppercase mb-2">Featured Drop</span>
          <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter mb-4">The Future of Music Ownership</h1>
          <p className="text-neutral-300 max-w-xl text-lg mb-6">Discover exclusive tracks, stream them in high quality, and collect the ones you love.</p>
          <button className="bg-white text-black font-bold py-3 px-8 rounded-full w-fit hover:scale-105 transition-transform">
            Listen Now
          </button>
        </div>
      </div>

      <header className="mb-10">
        <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-2">Explore</h1>
        <p className="text-neutral-400 text-lg">Discover new music and collect exclusive drops.</p>
      </header>

      {tracks.length === 0 ? (
        <div className="p-8 bg-neutral-900/50 rounded-xl border border-neutral-800 text-center">
          <p className="text-neutral-400">No tracks available yet.</p>
        </div>
      ) : (
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Available Drops</h2>
            <button className="text-sm font-semibold text-neutral-400 hover:text-white">See All</button>
          </div>
          
          <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {tracks.map((t) => (
              <li key={t.id} className="group">
                <Link
                  href={`/tracks/${t.id}`}
                  className="block bg-neutral-900/40 p-4 rounded-xl hover:bg-neutral-800/80 transition-all duration-300 relative"
                >
                  {/* Album Art Placeholder */}
                  <div className="aspect-square rounded-lg mb-4 shadow-xl overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-800 via-neutral-800 to-neutral-950 flex items-center justify-center">
                      <span className="text-5xl opacity-40 mix-blend-overlay">ðŸ’¿</span>
                    </div>
                  </div>
                  
                  {/* Track Info */}
                  <h3 className="font-bold text-white text-base truncate">{t.title}</h3>
                  <p className="text-sm text-neutral-400 truncate mt-1">{t.artist_name}</p>
                  
                  {/* Price Badge & Supply */}
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold bg-black/50 px-2.5 py-1 rounded-md text-emerald-400 border border-emerald-900/50">
                      {formatPrice(t.primary_price_cents)} CRD
                    </span>
                    <span className="text-xs font-medium text-neutral-500">{t.supply} left</span>
                  </div>
                  
                  {/* Hover Play Button */}
                  <PlayButton track={t} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}