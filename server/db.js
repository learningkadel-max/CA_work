import Database from "better-sqlite3"
import { fileURLToPath } from "node:url"
import path from "node:path"
import fs from "node:fs"
import os from "node:os"
import { seedPracticeDemoData } from "./seed-demo.js"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)
const storageRoot = isServerless ? path.join(os.tmpdir(), "ca-work-tracker") : __dirname
const dataDir = path.join(storageRoot, "data")
const uploadsDir = path.join(storageRoot, "uploads")
fs.mkdirSync(dataDir, { recursive: true })
fs.mkdirSync(uploadsDir, { recursive: true })

export const UPLOADS_DIR = uploadsDir

export const db = new Database(path.join(dataDir, "ca_work_tracker.db"))
try {
  db.pragma("journal_mode = WAL")
} catch {
  // ignore if WAL is unavailable on ephemeral storage
}
db.pragma("foreign_keys = ON")

db.exec(`
CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  business_name TEXT,
  contact_person TEXT,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  address TEXT,
  pan TEXT,
  gstin TEXT,
  engagement_type TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','employee','client')),
  phone TEXT,
  designation TEXT CHECK (designation IN ('TL','Junior') OR designation IS NULL),
  client_id INTEGER REFERENCES clients(id),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS task_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  default_frequency TEXT NOT NULL DEFAULT 'one-time'
    CHECK (default_frequency IN ('one-time','weekly','monthly','quarterly','yearly')),
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS subtask_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER NOT NULL REFERENCES task_templates(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  owner_id INTEGER REFERENCES users(id),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  frequency TEXT NOT NULL DEFAULT 'one-time'
    CHECK (frequency IN ('one-time','weekly','monthly','quarterly','yearly')),
  start_date TEXT,
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started','in_progress','pending_from_client','under_review','completed')),
  template_id INTEGER REFERENCES task_templates(id),
  recurrence_parent_id INTEGER REFERENCES tasks(id),
  review_notes TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
  subtask_id INTEGER REFERENCES subtasks(id) ON DELETE SET NULL,
  request_id INTEGER REFERENCES document_requests(id) ON DELETE SET NULL,
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  mime_type TEXT,
  size INTEGER,
  kind TEXT NOT NULL DEFAULT 'other' CHECK (kind IN ('client_upload','proof','final','other')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS subtasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assignee_id INTEGER REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started','in_progress','pending_from_client','completed')),
  due_date TEXT,
  proof_document_id INTEGER REFERENCES documents(id),
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS document_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  subtask_id INTEGER REFERENCES subtasks(id) ON DELETE SET NULL,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  requested_by INTEGER NOT NULL REFERENCES users(id),
  item_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','uploaded')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  link TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS task_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  is_internal INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`)

export function seed() {
  seedPracticeDemoData(db, uploadsDir, { forceReset: false })
}

export function resetDemoData() {
  seedPracticeDemoData(db, uploadsDir, { forceReset: true })
}
