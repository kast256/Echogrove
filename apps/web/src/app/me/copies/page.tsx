import { fetchMyCopies } from "@/lib/api";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function MyCopiesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) {
    return (
      <main className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
        <p>You must be <a className="underline" href="/login">signed in</a> to view your collection.</p>
      </main>
    );
  }
  let copies: Awaited<ReturnType<typeof fetchMyCopies>> = [];
  let error: string | null = null;
  try {
    copies = await fetchMyCopies(token);
  } catch (e) {
    error = e instanceof Error ? e.message : "unknown error";
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
      <a href="/" className="text-sm text-neutral-400 hover:underline">&larr; Back</a>
      <h1 className="text-3xl font-bold mt-4">My Collection</h1>
      {error && <p className="text-red-400 mt-4">{error}</p>}
      {!error && copies.length === 0 && <p className="text-neutral-400 mt-4">You do not own any copies yet.</p>}
      {copies.length > 0 && (
        <ul className="mt-6 space-y-2 max-w-md">
          {copies.map((c) => (
            <li key={c.copy_id} className="border border-neutral-800 rounded p-3 bg-neutral-900">
              <div className="font-semibold">{c.title}</div>
              <div className="text-sm text-neutral-400">{c.artist_name}</div>
              <div className="text-xs text-neutral-500 mt-1">copy #{c.copy_id}</div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}