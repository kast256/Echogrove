import { fetchTracks, Track } from "@/lib/api";

export const dynamic = "force-dynamic";

function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

export default async function Home() {
  let tracks: Track[] = [];
  let error: string | null = null;
  try {
    tracks = await fetchTracks();
  } catch (e) {
    error = e instanceof Error ? e.message : "unknown error";
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">EchoGrove</h1>
        <p className="text-neutral-400 mt-1">Music, owned by the people who make and buy it.</p>
      </header>

      {error && (
        <div className="mb-4 p-4 border border-red-700 bg-red-950 text-red-200 rounded">
          Could not reach the API: {error}. Is uvicorn running on :8000?
        </div>
      )}

      {!error && tracks.length === 0 && (
        <p className="text-neutral-400">No tracks for sale yet.</p>
      )}

      {tracks.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tracks.map((t) => (
            <li key={t.id} className="border border-neutral-800 rounded-lg p-5 bg-neutral-900">
              <h2 className="text-lg font-semibold">{t.title}</h2>
              <p className="text-neutral-400 text-sm">{t.artist_name}</p>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-2xl font-mono">{formatPrice(t.primary_price_cents)}</span>
                <span className="text-xs text-neutral-500 uppercase tracking-wide">credits</span>
              </div>
              <p className="text-xs text-neutral-500 mt-2">{t.supply} copies</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}