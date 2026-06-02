import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <FileQuestion className="mb-3 h-10 w-10 text-black/40 dark:text-white/40" />
      <h1 className="mb-2 text-2xl font-semibold">List not found</h1>
      <p className="mb-6 text-sm text-black/60 dark:text-white/60">
        The code doesn&apos;t match any list, or it has expired.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-[color:var(--color-brand)] px-4 py-2 text-sm font-medium text-white hover:bg-[color:var(--color-brand-dark)]"
      >
        Start a new list
      </Link>
    </main>
  );
}
