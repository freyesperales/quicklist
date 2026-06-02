# quicklist

Shared shopping and todo lists. No signup. No account. No login.

You create a list, get a 6-letter code (Kahoot-style), share it with whoever, and everyone edits the same list in real-time. Codes auto-expire after 7 days.

## Why

Existing shared-list apps all want everyone to install something and create an account. AnyList wants your email. Google Keep wants a Google account. WhatsApp lists are read-only blobs. quicklist is the smallest thing that works: open a URL, share a code, start typing.

## Stack

- **Next.js 16** App Router + TypeScript (strict)
- **Tailwind 4** (no `tailwind.config.js`)
- **better-sqlite3** with a file at `./data/quicklist.db`
- Realtime via **2-second polling** (pauses when the tab is hidden)
- No auth — the 6-letter code is the auth boundary
- Validated with **zod**, tested with **vitest**

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

Tests and typecheck:

```bash
npm test
npm run typecheck
```

Build:

```bash
npm run build
npm start
```

## Project shape

```
src/
  app/
    page.tsx           landing
    r/[code]/page.tsx  the list view
    api/lists/...      JSON API (create, fetch, mutate)
  components/          ListView (client), ItemRow, ShareButton, EmptyState
  lib/
    codes.ts           6-char generator (alphabet excludes 0/O/1/I/L)
    db.ts              better-sqlite3 schema + queries
    rate-limit.ts      in-memory IP throttle for list creation
    types.ts           List + ListItem
tests/codes.test.ts
data/                  sqlite file lives here (gitignored)
```

## Codes

6 characters, uppercase, alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789` — excludes 0, O, 1, I, L so nobody mistakes a `0` for an `O` over the phone. Generated with `crypto.randomBytes` and reject-sampling. The collision test runs 10,000 generations and asserts zero duplicates.

## Rate limit

`POST /api/lists` is throttled to 5 lists per hour per IP, in-memory. Good enough for v0.1; swap for a real store when this matters.

## Cleanup

Expired lists are deleted lazily on every `GET /api/lists/[code]`, throttled to once a minute via an in-process flag. No cron, no worker.

## Deploy

### Self-host (recommended)

Any Node host with a persistent volume. Set `DATA_DIR=/var/data/quicklist` (or wherever you want the sqlite file). Lists persist across restarts.

```bash
DATA_DIR=/var/data/quicklist npm run build
DATA_DIR=/var/data/quicklist node .next/standalone/server.js
```

### Vercel

It works, but with a caveat: Vercel filesystems are ephemeral, so the sqlite file disappears across deploys (and possibly across cold starts on serverless). Set `DATA_DIR=/tmp/quicklist` and accept that **lists won't persist across deploys**. Fine for a demo, not production.

### Free-tier friendly alternative

For real persistence on a free tier, swap better-sqlite3 for **Turso** (libSQL) — same SQL, hosted, generous free tier, works from edge runtimes. Not implemented in v0.1; would be a 1-file change in `src/lib/db.ts`.

## License

MIT — see LICENSE.
