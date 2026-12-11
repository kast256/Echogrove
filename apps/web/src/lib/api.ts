const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type Track = {
  id: number;
  title: string;
  artist_name: string;
  supply: number;
  primary_price_cents: number;
  artist_royalty_bps: number;
};

export type TrackDetail = {
  id: number;
  title: string;
  artist_name: string;
  status: string;
  supply: number;
  primary_price_cents: number;
  copies_minted: number;
  created_at: string;
};

export type PurchaseResult = {
  transfer_id: number;
  copy_id: number;
  price_cents: number;
  platform_fee_cents: number;
  artist_credited_cents: number;
};

export type OwnedCopy = {
  copy_id: number;
  track_id: number;
  title: string;
  artist_name: string;
};

export type UserProfile = {
  id: number;
  display_name: string;
  email: string;
  balance_cents: number;
};

export async function fetchTracks(): Promise<Track[]> {
  const res = await fetch(`${API_URL}/tracks`, { cache: "no-store" });
  if (!res.ok) throw new Error(`fetchTracks failed: ${res.status}`);
  return res.json();
}

export async function fetchTrackDetail(id: number): Promise<TrackDetail> {
  const res = await fetch(`${API_URL}/tracks/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`fetchTrackDetail failed: ${res.status}`);
  return res.json();
}

export async function login(email: string, password: string) {
  const res = await fetch(`${API_URL}/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: "login failed" }));
    throw new Error(body.detail || `login failed: ${res.status}`);
  }
  return res.json() as Promise<{ access_token: string; token_type: string; expires_in: number }>;
}

export async function signup(email: string, password: string, display_name: string) {
  const res = await fetch(`${API_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, display_name }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: "signup failed" }));
    throw new Error(typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail));
  }
}

export async function buyTrack(trackId: number, token: string): Promise<PurchaseResult> {
  const res = await fetch(`${API_URL}/tracks/${trackId}/buy`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: `buy failed: ${res.status}` }));
    throw new Error(body.detail || `buy failed: ${res.status}`);
  }
  return res.json();
}

export async function fetchMyCopies(token: string): Promise<OwnedCopy[]> {
  const res = await fetch(`${API_URL}/users/me/copies`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`fetchMyCopies failed: ${res.status}`);
  return res.json();
}

export async function fetchMe(token: string): Promise<UserProfile> {
  const res = await fetch(`${API_URL}/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch user profile");
  return res.json();
}

export async function topUpWallet(token: string, amountCents: number) {
  const res = await fetch(`${API_URL}/users/me/topup`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}` 
    },
    body: JSON.stringify({ amount_cents: amountCents }),
  });
  if (!res.ok) throw new Error("Top up failed");
  return res.json();
}

export async function listCopyForSale(token: string, copyId: number, priceCents: number) {
  const res = await fetch(`${API_URL}/tracks/copies/${copyId}/list`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}` 
    },
    body: JSON.stringify({ price_cents: priceCents }),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "Failed to list" }));
    throw new Error(error.detail);
  }
  return res.json();
}

export { API_URL };