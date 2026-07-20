"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.login(email.trim(), password);
      router.replace("/tree");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-7 w-7 rounded-lg bg-primary" />
            <span className="font-mono text-xs tracking-widest uppercase text-[color:var(--ink-3)]">
              OrgOS Console
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Administration</h1>
          <p className="text-sm text-[color:var(--ink-2)] mt-1">
            Sign in to manage the organizational hierarchy.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="bg-[color:var(--surface)] border border-[color:var(--line)] rounded-2xl p-6 shadow-sm"
        >
          <label className="block text-xs font-medium text-[color:var(--ink-2)] mb-1.5">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
            className="w-full rounded-xl border border-[color:var(--line)] px-3.5 py-2.5 text-sm mb-4 outline-none focus:border-primary-500"
            placeholder="you@church.org"
          />
          <label className="block text-xs font-medium text-[color:var(--ink-2)] mb-1.5">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-xl border border-[color:var(--line)] px-3.5 py-2.5 text-sm mb-4 outline-none focus:border-primary-500"
            placeholder="••••••••"
          />
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-100 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-primary text-white font-semibold text-sm py-3 disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
