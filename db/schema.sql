PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT,
  org TEXT,
  dept TEXT,
  level INTEGER,
  location TEXT,
  manager TEXT
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  role_name TEXT,
  privilege_level INTEGER,
  domain TEXT
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id TEXT,
  role_id TEXT,
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS role_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  requested_roles TEXT,
  reason TEXT,
  created_at TEXT,
  status TEXT,
  risk_score INTEGER,
  risk_level TEXT,
  flags TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS sod_rules (
  id TEXT PRIMARY KEY,
  role_a TEXT,
  role_b TEXT,
  severity TEXT,
  description TEXT
);

CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY,
  request_id TEXT,
  approver TEXT,
  decision TEXT,
  decided_at TEXT,
  ai_summary TEXT,
  FOREIGN KEY (request_id) REFERENCES role_requests(id)
);

CREATE INDEX IF NOT EXISTS idx_role_requests_user_id
  ON role_requests (user_id);

CREATE INDEX IF NOT EXISTS idx_role_requests_created_at
  ON role_requests (created_at);

CREATE INDEX IF NOT EXISTS idx_approvals_request_id
  ON approvals (request_id);
