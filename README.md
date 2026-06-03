# quicklist

> Shared shopping and todo lists. No signup, no account, no app to install.

You create a list, get a 6-letter code (Kahoot-style), share it with whoever, and everyone edits the same list in real time. Codes auto-expire after 7 days. The whole thing is one page and one polling loop.

Existing shared-list apps all want everyone to install something and create an account. AnyList wants your email. Google Keep wants a Google account. WhatsApp lists are read-only blobs. quicklist is the smallest thing that works: open a URL, share a code, start typing.

[![Status](https://img.shields.io/badge/status-alpha-yellow)](#)
[![License](https://img.shields.io/badge/license-MIT-green)](./LICENSE)
[![Tests](https://img.shields.io/badge/tests-7%20passing-brightgreen)](#)

## Demo

1. Land on `/`. One input: *what's this list for?*
2. Submit. You get redirected to `/r/ABCDEF` — that's your share URL.
3. Read the URL aloud, send the 6 letters by SMS, or scan the QR. Anyone with the code joins.
4. Everyone sees additions, edits, and ticks within ~2 seconds. The tab pauses polling when hidden so it doesn't drain battery.
5. After 7 days of inactivity the list is purged. No accounts to delete.

## Features

- 6-letter share codes with a phone-safe alphabet (no `0/O/1/I/L`)
- Real-time-ish collaboration via 2-second polling, paused when the tab is hidden
- Optimistic UI — edits appear instantly and reconcile on the next poll
- Auto-expire after 7 days, lazily on read (no cron, no worker)
- Per-IP rate limit on list creation (5 / hour)
- QR code on the share screen for one-tap join from a phone
- Strict TypeScript, no `any`, no analytics, no third-party fonts
- One SQLite file. Backup is `cp`.

## Quickstart

```bash
git clone https://github.com/freyesperales/quicklist
cd quicklist
npm install
npm run dev
```

Open `http://localhost:3000`. Type a list name, hit *Create list*, copy the URL from the address bar, paste it into a second browser. Type in one — the other catches up within two seconds.

## How it works

**Codes.** `src/lib/codes.ts` generates 6-char codes from a 31-symbol alphabet using `crypto.randomBytes` with reject-sampling on a 5-bit mask. The collision test runs 10,000 generations and asserts zero duplicates. The alphabet drops `0/O/1/I/L` so nobody mistakes a zero for an O over the phone.

**Storage.** `src/lib/db.ts` opens a single better-sqlite3 file at `${DATA_DIR ?? "./data"}/quicklist.db` with two tables (`lists`, `list_items`). All queries are synchronous prepared statements — better-sqlite3 is fast enough that turning these async would only add latency. The DB file is the entire backend state.

**Polling + optimistic updates.** The list view is a Client Component that fetches `/api/lists/[code]` every 2000ms, gated on `document.visibilityState === "visible"`. Local mutations (add/toggle/delete) update React state immediately and `POST`/`PATCH`/`DELETE` in parallel. The next poll reconciles — if the server rejects an edit, the next response overwrites the optimistic state. There is no CRDT, no operational transform, just "last write wins per item" — fine for shopping lists.

**Cleanup.** Every `GET /api/lists/[code]` checks an in-process `lastCleanup` flag. If it's been more than 60s, it runs `DELETE FROM lists WHERE expires_at < now()` and updates the flag. No cron, no worker. The cost is one extra `DELETE` per minute per process — invisible.

## Deploy

### Self-host (recommended)

Any Node host with a persistent volume. Set `DATA_DIR=/var/data/quicklist` and lists survive restarts.

```bash
DATA_DIR=/var/data/quicklist npm run build
DATA_DIR=/var/data/quicklist npm start
```

A 5-line `systemd` unit + a Caddy reverse-proxy block is enough. Memory footprint is well under 100 MB.

### Vercel

Works for compute but **the filesystem is ephemeral** — the sqlite file disappears across deploys and possibly across cold starts. Set `DATA_DIR=/tmp/quicklist` if you must, and accept that **lists won't persist across deploys**. Fine for a demo.

For real persistence on Vercel, swap better-sqlite3 for **Turso** (libSQL) — same SQL dialect, hosted, generous free tier, works from edge runtimes. It's a ~20-line diff in `src/lib/db.ts` (swap `Database` for `createClient`, swap `.prepare().run()` for `await client.execute()`). The schema ports verbatim.

### Cloudflare

Cloudflare Pages can't run better-sqlite3 (no native modules in Workers). Use **D1** (Cloudflare's SQLite) or Turso. Same schema rewrite as Vercel.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATA_DIR` | `./data` | Where the SQLite file lives. Set to a persistent volume in production. |

## Development

```bash
npm run dev          # http://localhost:3000
npm run build
npm test             # vitest run — 7 tests
npm run typecheck    # tsc --noEmit
```

### Project layout

```
src/
├── app/
│   ├── page.tsx              landing (create + join)
│   ├── r/[code]/page.tsx     the list view
│   └── api/lists/...         JSON API (create, fetch, mutate, item ops)
├── components/               ListView, ItemRow, ShareButton, EmptyState
└── lib/
    ├── codes.ts              6-char generator + validator
    ├── db.ts                 better-sqlite3 schema + queries
    ├── rate-limit.ts         in-memory IP throttle
    └── types.ts              List + ListItem
tests/
└── codes.test.ts             7 vitest cases incl. 10k-collision check
data/                         sqlite file (gitignored)
```

### The interesting bit

The optimistic-update pattern lives in `src/components/ListView.tsx`. The component holds a `local` copy of items, fires the mutation, and immediately patches `local`. The poll runs every 2s and merges the server response back into state. The merge is intentionally dumb — `setItems(serverItems)` — because items are keyed by integer ID and a stale optimistic insert just disappears on the next tick. With 2-5 concurrent users on a shopping list this is invisible; with 50 it would need a real sync layer.

## Privacy and limits

- **The share code is the auth.** Anyone with `ABCDEF` can read and edit the list. There are no roles, no owners, no logins.
- **Codes expire after 7 days of inactivity.** "Inactive" means no `GET` or mutation in that window. Touch the list and the clock resets.
- **No telemetry.** No analytics, no Sentry, no fonts pulled from a CDN. The only network calls from your browser are to your own server.
- **Rate limit is in-memory.** Per-IP and per-process. Behind a load balancer you'd want a shared store (Redis, Upstash). For v0.1, fine.

## Roadmap

- Real-time over SSE instead of polling (gated behind a feature flag — polling is the floor)
- Per-item assignees ("who's getting this?")
- Item categories / sections, reorderable
- Turso adapter shipped in-repo (env-flag switch between local sqlite and libSQL)
- Optional PIN on a list for sensitive todos
- Native share-sheet shortcuts (Android/iOS PWA install)

## Contributing

PRs welcome:

1. Open an issue first for non-trivial changes.
2. `npm test && npm run typecheck` must pass.
3. No `any`. If you must, explain *why* in a comment.

## License

[MIT](./LICENSE) (c) Francisco Reyes
