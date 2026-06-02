"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ListChecks, ArrowRight, Loader2 } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createList(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Failed to create list");
      }
      const body = (await res.json()) as { code: string };
      router.push(`/r/${body.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setCreating(false);
    }
  }

  function joinList(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length === 0) return;
    router.push(`/r/${cleaned}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-10">
      <div className="mb-8 flex items-center gap-2">
        <ListChecks className="h-8 w-8 text-[color:var(--color-brand)]" />
        <h1 className="text-3xl font-semibold tracking-tight">quicklist</h1>
      </div>

      <form onSubmit={createList} className="w-full space-y-3">
        <label htmlFor="name" className="block text-sm font-medium">
          What&apos;s this list for?
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoFocus
          placeholder="Saturday groceries"
          className="w-full rounded-lg border border-black/10 bg-white px-4 py-3 text-base outline-none focus:border-[color:var(--color-brand)] focus:ring-2 focus:ring-[color:var(--color-brand)]/30 dark:border-white/10 dark:bg-white/5"
        />
        <button
          type="submit"
          disabled={!name.trim() || creating}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[color:var(--color-brand)] px-4 py-3 text-base font-medium text-white transition hover:bg-[color:var(--color-brand-dark)] disabled:opacity-50"
        >
          {creating ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              Create list
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </form>

      <div className="my-8 h-px w-full bg-black/10 dark:bg-white/10" />

      <form onSubmit={joinList} className="w-full space-y-2">
        <label htmlFor="code" className="block text-sm font-medium">
          Have a code?
        </label>
        <input
          id="code"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={6}
          placeholder="ABC123"
          className="w-full rounded-lg border border-black/10 bg-white px-4 py-3 text-center font-mono text-lg tracking-[0.3em] uppercase outline-none focus:border-[color:var(--color-brand)] focus:ring-2 focus:ring-[color:var(--color-brand)]/30 dark:border-white/10 dark:bg-white/5"
        />
      </form>

      <p className="mt-10 text-center text-sm text-black/60 dark:text-white/60">
        Shared lists. No signup. Codes expire in 7 days.
      </p>
    </main>
  );
}
