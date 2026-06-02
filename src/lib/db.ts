import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { List, ListItem } from "./types";

const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "quicklist.db");

let _db: Database.Database | null = null;

function init(db: Database.Database) {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS lists (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      list_code TEXT NOT NULL REFERENCES lists(code) ON DELETE CASCADE,
      text TEXT NOT NULL,
      checked INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS items_list ON items(list_code);
  `);
}

export function getDb(): Database.Database {
  if (_db) return _db;
  mkdirSync(DATA_DIR, { recursive: true });
  _db = new Database(DB_PATH);
  init(_db);
  return _db;
}

// Throttled cleanup of expired lists — runs at most every 60s
let _lastCleanup = 0;
export function maybeCleanupExpired(): void {
  const now = Date.now();
  if (now - _lastCleanup < 60_000) return;
  _lastCleanup = now;
  try {
    getDb().prepare("DELETE FROM lists WHERE expires_at < ?").run(now);
  } catch {
    // best-effort
  }
}

type ListRow = {
  code: string;
  name: string;
  created_at: number;
  expires_at: number;
};

type ItemRow = {
  id: string;
  list_code: string;
  text: string;
  checked: number;
  position: number;
  created_at: number;
};

function rowToList(r: ListRow): List {
  return {
    code: r.code,
    name: r.name,
    createdAt: r.created_at,
    expiresAt: r.expires_at,
  };
}

function rowToItem(r: ItemRow): ListItem {
  return {
    id: r.id,
    listCode: r.list_code,
    text: r.text,
    checked: r.checked === 1,
    position: r.position,
    createdAt: r.created_at,
  };
}

export function getList(code: string): List | null {
  const row = getDb()
    .prepare("SELECT * FROM lists WHERE code = ?")
    .get(code) as ListRow | undefined;
  return row ? rowToList(row) : null;
}

export function getItems(code: string): ListItem[] {
  const rows = getDb()
    .prepare(
      "SELECT * FROM items WHERE list_code = ? ORDER BY checked ASC, position ASC, created_at ASC"
    )
    .all(code) as ItemRow[];
  return rows.map(rowToItem);
}

export function createList(args: {
  code: string;
  name: string;
  ttlMs: number;
}): List {
  const now = Date.now();
  const list: List = {
    code: args.code,
    name: args.name,
    createdAt: now,
    expiresAt: now + args.ttlMs,
  };
  getDb()
    .prepare(
      "INSERT INTO lists (code, name, created_at, expires_at) VALUES (?, ?, ?, ?)"
    )
    .run(list.code, list.name, list.createdAt, list.expiresAt);
  return list;
}

export function updateListName(code: string, name: string): boolean {
  const res = getDb()
    .prepare("UPDATE lists SET name = ? WHERE code = ?")
    .run(name, code);
  return res.changes > 0;
}

export function addItem(args: {
  id: string;
  code: string;
  text: string;
}): ListItem | null {
  const list = getList(args.code);
  if (!list) return null;
  const now = Date.now();
  const positionRow = getDb()
    .prepare(
      "SELECT COALESCE(MAX(position), -1) AS max_pos FROM items WHERE list_code = ?"
    )
    .get(args.code) as { max_pos: number };
  const position = positionRow.max_pos + 1;
  getDb()
    .prepare(
      "INSERT INTO items (id, list_code, text, checked, position, created_at) VALUES (?, ?, ?, 0, ?, ?)"
    )
    .run(args.id, args.code, args.text, position, now);
  return {
    id: args.id,
    listCode: args.code,
    text: args.text,
    checked: false,
    position,
    createdAt: now,
  };
}

export function toggleItem(
  code: string,
  id: string,
  checked: boolean
): boolean {
  const res = getDb()
    .prepare("UPDATE items SET checked = ? WHERE id = ? AND list_code = ?")
    .run(checked ? 1 : 0, id, code);
  return res.changes > 0;
}

export function updateItemText(
  code: string,
  id: string,
  text: string
): boolean {
  const res = getDb()
    .prepare("UPDATE items SET text = ? WHERE id = ? AND list_code = ?")
    .run(text, id, code);
  return res.changes > 0;
}

export function deleteItem(code: string, id: string): boolean {
  const res = getDb()
    .prepare("DELETE FROM items WHERE id = ? AND list_code = ?")
    .run(id, code);
  return res.changes > 0;
}

export function codeExists(code: string): boolean {
  const row = getDb()
    .prepare("SELECT 1 AS x FROM lists WHERE code = ?")
    .get(code) as { x: number } | undefined;
  return row !== undefined;
}
