import { Sparkles } from "lucide-react";

export default function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-black/15 px-6 py-10 text-center dark:border-white/15">
      <Sparkles className="mb-2 h-6 w-6 text-black/40 dark:text-white/40" />
      <p className="text-sm text-black/60 dark:text-white/60">
        No items yet. Add the first one above.
      </p>
    </div>
  );
}
