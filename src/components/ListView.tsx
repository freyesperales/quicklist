"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import type { List, ListItem } from "@/lib/types";
import ItemRow from "./ItemRow";
import EmptyState from "./EmptyState";
import ShareButton from "./ShareButton";

interface Props {
  initialList: List;
  initialItems: ListItem[];
}

function expiresInLabel(expiresAt: number, now: number): string {
  const ms = expiresAt - now;
  if (ms <= 0) return "expired";
  const totalHours = Math.floor(ms / (60 * 60 * 1000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h`;
  const mins = Math.max(1, Math.floor(ms / 60_000));
  return `${mins}m`;
}

function sortItems(items: ListItem[]): ListItem[] {
  return [...items].sort((a, b) => {
    if (a.checked !== b.checked) return a.checked ? 1 : -1;
    if (a.position !== b.position) return a.position - b.position;
    return a.createdAt - b.createdAt;
  });
}

export default function ListView({ initialList, initialItems }: Props) {
  const [list, setList] = useState<List>(initialList);
  const [items, setItems] = useState<ListItem[]>(sortItems(initialItems));
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(initialList.name);
  const [now, setNow] = useState(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Tick clock every minute for expiry display
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Poll every 2s while visible
  const poll = useCallback(async () => {
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    try {
      const res = await fetch(`/api/lists/${list.code}`, { cache: "no-store" });
      if (!res.ok) return;
      const body = (await res.json()) as { list: List; items: ListItem[] };
      setItems((prev) => {
        // Only replace if server state differs — preserve optimistic items not yet ACKed
        const serverIds = new Set(body.items.map((i) => i.id));
        const pendingLocal = prev.filter(
          (p) => p.id.startsWith("tmp-") && !serverIds.has(p.id)
        );
        return sortItems([...body.items, ...pendingLocal]);
      });
      setList(body.list);
      if (!editingName) setNameDraft(body.list.name);
    } catch {
      // ignore
    }
  }, [list.code, editingName]);

  useEffect(() => {
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [poll]);

  // Add item — optimistic
  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || adding) return;
    const tmpId = `tmp-${crypto.randomUUID()}`;
    const optimistic: ListItem = {
      id: tmpId,
      listCode: list.code,
      text: trimmed,
      checked: false,
      position: items.length,
      createdAt: Date.now(),
    };
    setItems((prev) => sortItems([...prev, optimistic]));
    setText("");
    setAdding(true);
    inputRef.current?.focus();
    try {
      const res = await fetch(`/api/lists/${list.code}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      if (!res.ok) throw new Error("Failed to add");
      const body = (await res.json()) as { item: ListItem };
      setItems((prev) =>
        sortItems(prev.map((it) => (it.id === tmpId ? body.item : it)))
      );
    } catch {
      setItems((prev) => prev.filter((it) => it.id !== tmpId));
    } finally {
      setAdding(false);
    }
  }

  async function toggleItem(id: string, checked: boolean) {
    const before = items;
    setItems((prev) =>
      sortItems(prev.map((it) => (it.id === id ? { ...it, checked } : it)))
    );
    try {
      const res = await fetch(`/api/lists/${list.code}/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checked }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      setItems(before);
    }
  }

  async function deleteItem(id: string) {
    const before = items;
    setItems((prev) => prev.filter((it) => it.id !== id));
    try {
      const res = await fetch(`/api/lists/${list.code}/items/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      setItems(before);
    }
  }

  async function saveName() {
    const trimmed = nameDraft.trim();
    setEditingName(false);
    if (!trimmed || trimmed === list.name) {
      setNameDraft(list.name);
      return;
    }
    const before = list;
    setList({ ...list, name: trimmed });
    try {
      const res = await fetch(`/api/lists/${list.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      setList(before);
      setNameDraft(before.name);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-4 pb-32 pt-6">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-black/60 transition hover:text-black dark:text-white/60 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          New list
        </Link>
      </div>

      {editingName ? (
        <input
          type="text"
          value={nameDraft}
          autoFocus
          maxLength={80}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={saveName}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") {
              setNameDraft(list.name);
              setEditingName(false);
            }
          }}
          className="mb-6 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-2xl font-semibold outline-none focus:border-[color:var(--color-brand)] focus:ring-2 focus:ring-[color:var(--color-brand)]/30 dark:border-white/10 dark:bg-white/5"
        />
      ) : (
        <h1
          className="mb-6 cursor-pointer break-words text-2xl font-semibold tracking-tight"
          onClick={() => setEditingName(true)}
          title="Click to rename"
        >
          {list.name}
        </h1>
      )}

      <form onSubmit={addItem} className="mb-4 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={200}
          placeholder="Add an item…"
          className="flex-1 rounded-lg border border-black/10 bg-white px-4 py-3 text-base outline-none focus:border-[color:var(--color-brand)] focus:ring-2 focus:ring-[color:var(--color-brand)]/30 dark:border-white/10 dark:bg-white/5"
        />
        <button
          type="submit"
          disabled={!text.trim() || adding}
          className="inline-flex items-center justify-center rounded-lg bg-[color:var(--color-brand)] px-4 py-3 text-white transition hover:bg-[color:var(--color-brand-dark)] disabled:opacity-50"
          aria-label="Add item"
        >
          {adding ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              onToggle={toggleItem}
              onDelete={deleteItem}
            />
          ))}
        </ul>
      )}

      <footer className="fixed inset-x-0 bottom-0 border-t border-black/10 bg-white/90 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-black/80">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 text-xs text-black/70 dark:text-white/70">
          <span className="font-mono tracking-wider">Code: {list.code}</span>
          <div className="flex items-center gap-1">
            <ShareButton code={list.code} />
          </div>
          <span className="text-black/50 dark:text-white/50">
            {expiresInLabel(list.expiresAt, now)}
          </span>
        </div>
      </footer>
    </main>
  );
}
