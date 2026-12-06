"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signup, login } from "@/lib/api";
import { setToken } from "@/lib/auth";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      console.log('[signup] sending', { email, passwordLength: password.length });
      await signup(email, password, displayName);
      console.log('[signup] ok, now logging in');
      const { access_token, expires_in } = await login(email, password);
      console.log('[signup] login ok');
      setToken(access_token, expires_in);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "signup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-8">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 border border-neutral-800 rounded-lg p-6 bg-neutral-900">
        <h1 className="text-2xl font-bold">Create account</h1>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <label className="block">
          <span className="text-sm text-neutral-400">Display name</span>
          <input type="text" required value={displayName} onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded bg-neutral-800 border border-neutral-700" />
        </label>
        <label className="block">
          <span className="text-sm text-neutral-400">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded bg-neutral-800 border border-neutral-700" />
        </label>
        <label className="block">
          <span className="text-sm text-neutral-400">Password (min 12 chars)</span>
          <input type="password" required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded bg-neutral-800 border border-neutral-700" />
        </label>
        <button type="submit" disabled={busy}
          className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 font-medium">
          {busy ? "Creating..." : "Create account"}
        </button>
        <p className="text-xs text-neutral-500">
          Already have one? <a className="underline" href="/login">Sign in</a>
        </p>
      </form>
    </main>
  );
}