const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type Track = {
  id: number;
  title: string;
  artist_name: string;
  supply: number;
  primary_price_cents: number;
  artist_royalty_bps: number;
};

export async function fetchTracks(): Promise<Track[]> {
  const res = await fetch(`${API_URL}/tracks`, { cache: "no-store" });
  if (!res.ok) throw new Error(`fetchTracks failed: ${res.status}`);
  return res.json();
}

export { API_URL };