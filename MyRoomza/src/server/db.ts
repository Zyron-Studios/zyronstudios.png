import "server-only";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA } from "./schema";
import { seedReference, seedDemo } from "./seed";
import { seedSocialDemo } from "./seedSocial";
import { seedSaDemo } from "./seedSa";

export const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(DATA_DIR, "uploads");

const g = globalThis as unknown as { __mrdb?: DatabaseSync };

function open(): DatabaseSync {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(process.env.DATABASE_PATH ?? path.join(DATA_DIR, "myroomza.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 8000; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  // Seeding is idempotent (INSERT OR IGNORE) so concurrent build workers are safe.
  db.exec("BEGIN IMMEDIATE");
  try {
    seedReference(db);
    if (process.env.SEED_DEMO !== "false") { seedDemo(db); seedSocialDemo(db); seedSaDemo(db); }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return db;
}

export function db(): DatabaseSync {
  return (g.__mrdb ??= open());
}

type Row = Record<string, unknown>;
/** Parameterised helpers. Never interpolate user input into SQL strings. */
// node:sqlite returns null-prototype rows; spreading yields plain objects that can cross the server/client boundary.
export const all = <T = Row>(sql: string, ...p: SQLInputValue[]) => db().prepare(sql).all(...p).map((r) => ({ ...r })) as unknown as T[];
export const get = <T = Row>(sql: string, ...p: SQLInputValue[]) => {
  const r = db().prepare(sql).get(...p);
  return (r ? { ...r } : undefined) as unknown as T | undefined;
};
export const run = (sql: string, ...p: SQLInputValue[]) => db().prepare(sql).run(...p);

export function tx<T>(fn: () => T): T {
  db().exec("BEGIN IMMEDIATE");
  try { const r = fn(); db().exec("COMMIT"); return r; }
  catch (e) { db().exec("ROLLBACK"); throw e; }
}

export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
