"use client";

import { Trash2 } from "lucide-react";
import type { ListItem } from "@/lib/types";

interface Props {
  item: ListItem;
  onToggle: (id: string, checked: boolean) => void;
  onDelete: (id: string) => void;
}

export default function ItemRow({ item, onToggle, onDelete }: Props) {
  return (
    <li className="group flex items-center gap-3 rounded-lg border border-black/5 bg-white px-3 py-3 shadow-sm transition hover:border-black/10 dark:border-white/10 dark:bg-white/5">
      <input
        type="checkbox"
        checked={item.checked}
        onChange={(e) => onToggle(item.id, e.target.checked)}
        className="h-5 w-5 shrink-0 cursor-pointer accent-[color:var(--color-brand)]"
        aria-label={`Mark ${item.text} as done`}
      />
      <span
        className={`flex-1 break-words text-base ${
          item.checked
            ? "text-black/40 line-through dark:text-white/40"
            : "text-black dark:text-white"
        }`}
      >
        {item.text}
      </span>
      <button
        type="button"
        onClick={() => onDelete(item.id)}
        className="rounded-md p-1.5 text-black/40 opacity-0 transition hover:bg-red-500/10 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 dark:text-white/40"
        aria-label="Delete item"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}
