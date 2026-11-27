"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { safeRedirect } from "@/lib/safeRedirect";

function LoginForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        window.location.href = safeRedirect(searchParams.get("redirect"));
        return;
      }
      const data = await res.json().catch(() => null);
      setError(
        data?.error ||
          (res.status >= 500
            ? "Sign-in is temporarily unavailable. Please contact your administrator."
            : "Login failed"),
      );
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md">
      <h2 className="text-3xl font-black tracking-tight text-eaiq-deep">Sign in</h2>
      <p className="mt-2 text-sm text-slate-600">Access the EAiQ platform, agents and workflows.</p>

      {error && (
        <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <label htmlFor="email" className="mt-6 block text-sm font-semibold text-slate-700">
        Email
      </label>
      <input
        id="email"
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-slate-900 outline-none transition focus:border-eaiq-bright focus:ring-2 focus:ring-eaiq-bright/30"
      />

      <label htmlFor="password" className="mt-4 block text-sm font-semibold text-slate-700">
        Password
      </label>
      <input
        id="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-slate-900 outline-none transition focus:border-eaiq-bright focus:ring-2 focus:ring-eaiq-bright/30"
      />

      <button
        disabled={busy}
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-eaiq-bright px-4 py-3 text-sm font-bold text-white shadow transition-colors hover:bg-eaiq-blue disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        Sign in
      </button>

      <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
        <ShieldCheck className="h-4 w-4 text-eaiq-bright" />
        Read-only by default. Every action is approved by a person and logged.
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="eaiq-grid relative hidden overflow-hidden bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 top-1/3 h-96 w-96 rounded-full bg-eaiq-bright/30 blur-[120px]" />
        <div className="relative inline-flex flex-col items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/kpmg-logo.png" alt="KPMG" className="h-6 w-[60px] shrink-0 object-cover" />
          <span className="mt-1.5 w-full border-t border-white/20 pt-1.5">
            <span className="text-2xl font-extrabold tracking-tight leading-none">
            EA<span className="text-eaiq-cyan">i</span>Q
            </span>
          </span>
        </div>
        <div className="relative">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-eaiq-cyan">Connected · Intelligent · Resilient</p>
          <h1 className="max-w-lg text-5xl font-black leading-[1.05] tracking-tight">
            The AI orchestration layer for managing IT assets.
          </h1>
          <p className="mt-5 max-w-md text-lg text-slate-300">
            One knowledge-graph-grounded, auditable view of every asset, risk and change.
          </p>
        </div>
        <p className="relative text-xs text-slate-400">© 2026 KPMG. All rights reserved.</p>
      </section>

      <section className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-10 inline-flex flex-col items-start lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/kpmg-logo.png" alt="KPMG" className="h-6 w-[60px] shrink-0 object-cover" />
            <span className="mt-1.5 w-full border-t border-slate-200 pt-1.5">
              <span className="text-2xl font-extrabold leading-none tracking-tight text-eaiq-deep">
                EA<span className="text-eaiq-bright">i</span>Q
              </span>
            </span>
          </div>
          <Suspense fallback={<div className="text-slate-500">Loading...</div>}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
