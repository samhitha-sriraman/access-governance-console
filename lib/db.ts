import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const dbDir = path.join(process.cwd(), "db");
const dbPath = path.join(dbDir, "app.db");

let dbInstance: Database.Database | null = null;

export function getDb() {
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  if (!dbInstance) {
    dbInstance = new Database(dbPath);
    dbInstance.pragma("journal_mode = WAL");
    dbInstance.pragma("foreign_keys = ON");
  }

  return dbInstance;
}

export function getDbPath() {
  return dbPath;
}
