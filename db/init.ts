import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const schemaPath = path.join(process.cwd(), "db", "schema.sql");
const dbPath = path.join(process.cwd(), "db", "app.db");

const schemaSql = fs.readFileSync(schemaPath, "utf8");
const db = new Database(dbPath);

db.exec(schemaSql);

const userColumns = db
  .prepare("PRAGMA table_info(users)")
  .all() as Array<{ name: string }>;
const hasOrg = userColumns.some((column) => column.name === "org");
const hasManager = userColumns.some((column) => column.name === "manager");

if (!hasOrg) {
  db.exec("ALTER TABLE users ADD COLUMN org TEXT");
}

if (!hasManager) {
  db.exec("ALTER TABLE users ADD COLUMN manager TEXT");
}

db.close();

console.log(`Database initialized at ${dbPath}`);
