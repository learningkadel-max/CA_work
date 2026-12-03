import express from "express"
import cors from "cors"
import bcrypt from "bcryptjs"
import multer from "multer"
import path from "node:path"
import fs from "node:fs"
import crypto from "node:crypto"
import { fileURLToPath } from "node:url"
import { db, resetDemoData, seed, UPLOADS_DIR } from "./db.js"
import { sendEmail, welcomeEmailHtml } from "./email.js"
import {
  authRequired,
  roleRequired,
  signToken,
  audit,
  notify,
  createNextRecurrence,
  todayStr,
} from "./helpers.js"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 4000
const FIRM_NAME = process.env.FIRM_NAME || "Your CA Firm"
const PORTAL_URL =
  process.env.PORTAL_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:5173")

seed()

const app = express()
app.use(cors())
app.use(express.json())

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname)}`),
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
})

const publicUser = (u) => ({
  id: u.id, email: u.email, name: u.name, role: u.role,
  phone: u.phone, designation: u.designation, client_id: u.client_id, active: u.active,
})

function saveDocument(file, { client_id, task_id, subtask_id, request_id, uploaded_by, kind }) {
  const info = db
    .prepare(
      `INSERT INTO documents (client_id, task_id, subtask_id, request_id, uploaded_by, original_name, stored_name, mime_type, size, kind)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(client_id, task_id, subtask_id, request_id, uploaded_by, file.originalname, file.filename, file.mimetype, file.size, kind)
  return info.lastInsertRowid
}

function refreshTaskStatus(taskId) {
  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId)
  if (!task || task.status === "completed") return
  const subs = db.prepare("SELECT status FROM subtasks WHERE task_id = ?").all(taskId)
  const pendingReqs = db
    .prepare("SELECT COUNT(*) AS c FROM document_requests WHERE task_id = ? AND status = 'pending'")
    .get(taskId).c
  let status = task.status
  if (subs.length > 0 && subs.every((s) => s.status === "completed")) {
    status = "under_review"
  } else if (pendingReqs > 0) {
    status = "pending_from_client"
  } else if (subs.some((s) => s.status === "in_progress" || s.status === "completed") || task.status !== "not_started") {
    status = "in_progress"
  }
  if (status !== task.status) {
    db.prepare("UPDATE tasks SET status = ? WHERE id = ?").run(status, taskId)
  }
}

// ---------------- Auth ----------------

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {}
  const user = db.prepare("SELECT * FROM users WHERE email = ? AND active = 1").get(String(email || "").toLowerCase())
  if (!user || !bcrypt.compareSync(String(password || ""), user.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password" })
  }
  audit(user.id, "login", "user", user.id)
  res.json({ token: signToken(user), user: publicUser(user) })
})

app.get("/api/auth/me", authRequired, (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id)
  if (!user) return res.status(404).json({ error: "User not found" })
  res.json({ user: publicUser(user) })
})

app.post("/api/auth/change-password", authRequired, (req, res) => {
  const { currentPassword, newPassword } = req.body || {}
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters" })
  }
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id)
  if (!bcrypt.compareSync(String(currentPassword || ""), user.password_hash)) {
    return res.status(400).json({ error: "Current password is incorrect" })
  }
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(bcrypt.hashSync(newPassword, 10), user.id)
  audit(user.id, "change_password", "user", user.id)
  res.json({ ok: true })
})

// ---------------- Employees (admin) ----------------

app.get("/api/employees", authRequired, roleRequired("admin", "employee"), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.*,
         (SELECT COUNT(*) FROM tasks t WHERE t.owner_id = u.id AND t.status != 'completed') AS open_tasks,
         (SELECT COUNT(*) FROM subtasks s WHERE s.assignee_id = u.id AND s.status != 'completed') AS open_subtasks
       FROM users u WHERE u.role = 'employee' ORDER BY u.name`
    )
    .all()
  res.json(rows.map((u) => ({ ...publicUser(u), open_tasks: u.open_tasks, open_subtasks: u.open_subtasks })))
})

app.post("/api/employees", authRequired, roleRequired("admin"), (req, res) => {
  const { name, email, phone, designation, password } = req.body || {}
  if (!name || !email) return res.status(400).json({ error: "Name and email are required" })
  const tempPassword = password || crypto.randomBytes(4).toString("hex")
  try {
    const info = db
      .prepare("INSERT INTO users (email, password_hash, name, role, phone, designation) VALUES (?, ?, ?, 'employee', ?, ?)")
      .run(String(email).toLowerCase(), bcrypt.hashSync(tempPassword, 10), name, phone || null, designation || "Junior")
    audit(req.user.id, "create", "employee", info.lastInsertRowid, name)
    res.status(201).json({ id: info.lastInsertRowid, tempPassword })
  } catch {
    res.status(400).json({ error: "An employee with this email already exists" })
  }
})

app.patch("/api/employees/:id", authRequired, roleRequired("admin"), (req, res) => {
  const { name, phone, designation, active } = req.body || {}
  const emp = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'employee'").get(req.params.id)
  if (!emp) return res.status(404).json({ error: "Employee not found" })
  db.prepare("UPDATE users SET name = ?, phone = ?, designation = ?, active = ? WHERE id = ?").run(
    name ?? emp.name, phone ?? emp.phone, designation ?? emp.designation,
    active === undefined ? emp.active : active ? 1 : 0, emp.id
  )
  audit(req.user.id, "update", "employee", emp.id)
  res.json({ ok: true })
})

// ---------------- Clients ----------------

app.get("/api/clients", authRequired, roleRequired("admin", "employee"), (req, res) => {
  let rows
  const countSub = `(SELECT COUNT(*) FROM tasks t WHERE t.client_id = c.id AND t.status != 'completed') AS open_tasks`
  if (req.user.role === "admin") {
    rows = db.prepare(`SELECT c.*, ${countSub} FROM clients c ORDER BY c.name`).all()
  } else {
    rows = db
      .prepare(
        `SELECT DISTINCT c.*, ${countSub} FROM clients c
         JOIN tasks t ON t.client_id = c.id
         LEFT JOIN subtasks s ON s.task_id = t.id
         WHERE t.owner_id = ? OR s.assignee_id = ?
         ORDER BY c.name`
      )
      .all(req.user.id, req.user.id)
  }
  res.json(rows)
})

app.post("/api/clients", authRequired, roleRequired("admin", "employee"), async (req, res) => {
  const { name, business_name, contact_person, email, phone, address, pan, gstin, engagement_type } = req.body || {}
  if (!name || !email) return res.status(400).json({ error: "Client name and email are required" })
  const clientEmail = String(email).toLowerCase()
  const existing = db.prepare("SELECT id FROM clients WHERE email = ?").get(clientEmail)
  if (existing) return res.status(400).json({ error: "A client with this email already exists" })

  const tempPassword = crypto.randomBytes(4).toString("hex")
  const tx = db.transaction(() => {
    const c = db
      .prepare(
        `INSERT INTO clients (name, business_name, contact_person, email, phone, address, pan, gstin, engagement_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(name, business_name || null, contact_person || null, clientEmail, phone || null, address || null,
        pan || null, gstin || null, engagement_type || null)
    const clientId = c.lastInsertRowid
    db.prepare(
      "INSERT INTO users (email, password_hash, name, role, phone, client_id) VALUES (?, ?, ?, 'client', ?, ?)"
    ).run(clientEmail, bcrypt.hashSync(tempPassword, 10), contact_person || name, phone || null, clientId)
    return clientId
  })
  const clientId = tx()
  audit(req.user.id, "create", "client", clientId, name)

  await sendEmail({
    to: clientEmail,
    subject: `Welcome to ${FIRM_NAME} — Your Client Portal Access`,
    html: welcomeEmailHtml({ name: contact_person || name, firmName: FIRM_NAME, email: clientEmail, tempPassword, loginUrl: PORTAL_URL }),
  })
  res.status(201).json({ id: clientId, tempPassword, welcomeEmailSent: true })
})

app.patch("/api/clients/:id", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const c = db.prepare("SELECT * FROM clients WHERE id = ?").get(req.params.id)
  if (!c) return res.status(404).json({ error: "Client not found" })
  const fields = ["name", "business_name", "contact_person", "phone", "address", "pan", "gstin", "engagement_type", "active"]
  const updates = {}
  for (const f of fields) if (req.body[f] !== undefined) updates[f] = f === "active" ? (req.body[f] ? 1 : 0) : req.body[f]
  const sets = Object.keys(updates).map((f) => `${f} = ?`).join(", ")
  if (sets) db.prepare(`UPDATE clients SET ${sets} WHERE id = ?`).run(...Object.values(updates), c.id)
  audit(req.user.id, "update", "client", c.id)
  res.json({ ok: true })
})

// ---------------- Task templates ----------------

app.get("/api/templates", authRequired, (_req, res) => {
  const templates = db.prepare("SELECT * FROM task_templates ORDER BY name").all()
  const subs = db.prepare("SELECT * FROM subtask_templates ORDER BY sort_order").all()
  res.json(templates.map((t) => ({ ...t, subtasks: subs.filter((s) => s.template_id === t.id) })))
})

app.post("/api/templates", authRequired, roleRequired("admin"), (req, res) => {
  const { name, category, description, default_frequency, subtasks } = req.body || {}
  if (!name) return res.status(400).json({ error: "Template name is required" })
  const tx = db.transaction(() => {
    const info = db
      .prepare("INSERT INTO task_templates (name, category, description, default_frequency) VALUES (?, ?, ?, ?)")
      .run(name, category || null, description || null, default_frequency || "one-time")
    const id = info.lastInsertRowid
    const insertSub = db.prepare("INSERT INTO subtask_templates (template_id, title, sort_order) VALUES (?, ?, ?)")
    ;(subtasks || []).forEach((s, i) => insertSub.run(id, s, i + 1))
    return id
  })
  const id = tx()
  audit(req.user.id, "create", "template", id, name)
  res.status(201).json({ id })
})

app.patch("/api/templates/:id", authRequired, roleRequired("admin"), (req, res) => {
  const t = db.prepare("SELECT * FROM task_templates WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Template not found" })
  const { name, category, description, default_frequency, active, subtasks } = req.body || {}
  const tx = db.transaction(() => {
    db.prepare(
      "UPDATE task_templates SET name = ?, category = ?, description = ?, default_frequency = ?, active = ? WHERE id = ?"
    ).run(name ?? t.name, category ?? t.category, description ?? t.description,
      default_frequency ?? t.default_frequency, active === undefined ? t.active : active ? 1 : 0, t.id)
    if (Array.isArray(subtasks)) {
      db.prepare("DELETE FROM subtask_templates WHERE template_id = ?").run(t.id)
      const insertSub = db.prepare("INSERT INTO subtask_templates (template_id, title, sort_order) VALUES (?, ?, ?)")
      subtasks.forEach((s, i) => insertSub.run(t.id, s, i + 1))
    }
  })
  tx()
  audit(req.user.id, "update", "template", t.id)
  res.json({ ok: true })
})

// ---------------- Tasks ----------------

const taskWithDetails = (t, role = "admin") => {
  const client = db.prepare("SELECT id, name, business_name, email FROM clients WHERE id = ?").get(t.client_id)
  const owner = t.owner_id ? db.prepare("SELECT id, name, designation FROM users WHERE id = ?").get(t.owner_id) : null
  const subtasks = db
    .prepare(
      `SELECT s.*, u.name AS assignee_name, d.original_name AS proof_name
       FROM subtasks s LEFT JOIN users u ON u.id = s.assignee_id
       LEFT JOIN documents d ON d.id = s.proof_document_id
       WHERE s.task_id = ? ORDER BY s.id`
    )
    .all(t.id)
  const requests = db
    .prepare(
      `SELECT r.*, u.name AS requested_by_name,
        (SELECT d.original_name FROM documents d WHERE d.request_id = r.id ORDER BY d.id DESC LIMIT 1) AS uploaded_file_name,
        (SELECT d.id FROM documents d WHERE d.request_id = r.id ORDER BY d.id DESC LIMIT 1) AS uploaded_document_id
       FROM document_requests r JOIN users u ON u.id = r.requested_by
       WHERE r.task_id = ? ORDER BY r.id`
    )
    .all(t.id)
  const documents = db
    .prepare(
      `SELECT d.id, d.original_name, d.kind, d.size, d.created_at, u.name AS uploaded_by_name
       FROM documents d JOIN users u ON u.id = d.uploaded_by
       WHERE d.task_id = ? ORDER BY d.id DESC`
    )
    .all(t.id)
  const notes = db
    .prepare(
      `SELECT n.id, n.task_id, n.user_id, n.body, n.is_internal, n.created_at, u.name AS author_name, u.role AS author_role
       FROM task_notes n JOIN users u ON u.id = n.user_id
       WHERE n.task_id = ? ${role === "client" ? "AND n.is_internal = 0" : ""}
       ORDER BY n.id DESC`
    )
    .all(t.id)
  const activity =
    role === "client"
      ? []
      : db
          .prepare(
            `SELECT a.*, u.name AS user_name FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
             WHERE a.entity = 'task' AND a.entity_id = ? ORDER BY a.id DESC LIMIT 30`
          )
          .all(t.id)
  return { ...t, client, owner, subtasks, requests, documents, notes, activity }
}

app.get("/api/tasks", authRequired, (req, res) => {
  let rows
  const base = `
    SELECT t.*, c.name AS client_name, c.business_name, u.name AS owner_name,
      (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id) AS subtask_count,
      (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id AND s.status = 'completed') AS subtasks_completed
    FROM tasks t JOIN clients c ON c.id = t.client_id LEFT JOIN users u ON u.id = t.owner_id`
  if (req.user.role === "admin") {
    rows = db.prepare(`${base} ORDER BY t.created_at DESC`).all()
  } else if (req.user.role === "employee") {
    rows = db
      .prepare(
        `${base} WHERE t.owner_id = ? OR EXISTS (SELECT 1 FROM subtasks s WHERE s.task_id = t.id AND s.assignee_id = ?)
         ORDER BY t.created_at DESC`
      )
      .all(req.user.id, req.user.id)
  } else {
    rows = db.prepare(`${base} WHERE t.client_id = ? ORDER BY t.created_at DESC`).all(req.user.client_id)
  }
  res.json(rows)
})

app.post("/api/tasks", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const { client_id, title, description, category, owner_id, priority, frequency, start_date, due_date, template_id, subtasks } = req.body || {}
  if (!client_id || !title) return res.status(400).json({ error: "Client and title are required" })
  const client = db.prepare("SELECT * FROM clients WHERE id = ? AND active = 1").get(client_id)
  if (!client) return res.status(400).json({ error: "Invalid client" })
  if (owner_id) {
    const owner = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'employee' AND active = 1").get(owner_id)
    if (!owner) return res.status(400).json({ error: "Invalid task owner" })
  }

  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO tasks (client_id, title, description, category, owner_id, priority, frequency, start_date, due_date, template_id, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(client_id, title, description || null, category || null, owner_id || null,
        priority || "medium", frequency || "one-time", start_date || todayStr(), due_date || null,
        template_id || null, req.user.id)
    const taskId = info.lastInsertRowid

    let subList = Array.isArray(subtasks) ? subtasks : []
    if (template_id && subList.length === 0) {
      subList = db
        .prepare("SELECT title FROM subtask_templates WHERE template_id = ? ORDER BY sort_order")
        .all(template_id)
        .map((s) => s.title)
    }
    const insertSub = db.prepare("INSERT INTO subtasks (task_id, title) VALUES (?, ?)")
    for (const s of subList) insertSub.run(taskId, typeof s === "string" ? s : s.title)
    return taskId
  })
  const taskId = tx()
  audit(req.user.id, "create", "task", taskId, title)
  if (owner_id) {
    notify(owner_id, `You have been assigned as TL/owner of task "${title}" for ${client.name}`, `/tasks/${taskId}`)
    const ownerUser = db.prepare("SELECT email, name FROM users WHERE id = ?").get(owner_id)
    sendEmail({
      to: ownerUser.email,
      subject: `New task assigned: ${title}`,
      text: `Dear ${ownerUser.name},\n\nYou have been assigned as the TL/owner of task "${title}" for client ${client.name}.\nDue date: ${due_date || "not set"}.\n\nPlease log in to the portal to create sub-tasks and delegate work.\n\n${FIRM_NAME}`,
    })
  }
  res.status(201).json(taskWithDetails(db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId)))
})

app.get("/api/tasks/:id", authRequired, (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  if (req.user.role === "client" && t.client_id !== req.user.client_id) {
    return res.status(403).json({ error: "You do not have permission for this action" })
  }
  res.json(taskWithDetails(t, req.user.role))
})

app.post("/api/tasks/:id/notes", authRequired, (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  if (req.user.role === "client" && t.client_id !== req.user.client_id) {
    return res.status(403).json({ error: "You do not have permission for this action" })
  }
  const { body, is_internal } = req.body || {}
  if (!body || !String(body).trim()) return res.status(400).json({ error: "Message text is required" })
  const internalFlag = req.user.role === "client" ? 0 : is_internal === false ? 0 : 1
  const info = db
    .prepare("INSERT INTO task_notes (task_id, user_id, body, is_internal) VALUES (?, ?, ?, ?)")
    .run(t.id, req.user.id, String(body).trim(), internalFlag)
  audit(req.user.id, internalFlag ? "internal_note" : "client_message", "task", t.id, String(body).trim().slice(0, 80))
  if (!internalFlag) {
    if (req.user.role === "client" && t.owner_id) {
      notify(t.owner_id, `Client posted a message on "${t.title}"`, `/tasks/${t.id}`)
    } else if (req.user.role !== "client") {
      const clientUser = db.prepare("SELECT id FROM users WHERE client_id = ? AND role = 'client'").get(t.client_id)
      if (clientUser) notify(clientUser.id, `New message from your CA team on "${t.title}"`, `/tasks/${t.id}`)
    }
  }
  res.status(201).json({ id: info.lastInsertRowid })
})

app.post("/api/tasks/:id/next-period", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  if (t.frequency === "one-time") {
    return res.status(400).json({ error: "One-time tasks do not repeat" })
  }
  if (req.user.role === "employee" && t.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only admin or the task owner can generate the next period" })
  }
  const newTaskId = createNextRecurrence(t)
  audit(req.user.id, "generate_next_period", "task", t.id, `Created task #${newTaskId}`)
  res.status(201).json({ nextRecurringTaskId: newTaskId })
})

app.patch("/api/tasks/:id", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  if (req.user.role === "employee" && t.owner_id !== req.user.id && req.body.owner_id) {
    return res.status(403).json({ error: "Only admin or the task owner can reassign this task" })
  }
  const { title, description, category, owner_id, priority, frequency, start_date, due_date, review_notes } = req.body || {}
  db.prepare(
    `UPDATE tasks SET title = ?, description = ?, category = ?, owner_id = ?, priority = ?, frequency = ?,
       start_date = ?, due_date = ?, review_notes = ? WHERE id = ?`
  ).run(title ?? t.title, description ?? t.description, category ?? t.category,
    owner_id === undefined ? t.owner_id : owner_id, priority ?? t.priority, frequency ?? t.frequency,
    start_date ?? t.start_date, due_date === undefined ? t.due_date : due_date,
    review_notes ?? t.review_notes, t.id)
  audit(req.user.id, "update", "task", t.id)
  if (owner_id && owner_id !== t.owner_id) {
    notify(owner_id, `Task "${t.title}" has been assigned to you as TL/owner`, `/tasks/${t.id}`)
  }
  res.json({ ok: true })
})

// ---------------- Sub-tasks ----------------

app.post("/api/tasks/:id/subtasks", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  const { title, description, assignee_id, due_date } = req.body || {}
  if (!title) return res.status(400).json({ error: "Sub-task title is required" })
  if (assignee_id) {
    const emp = db.prepare("SELECT id, name FROM users WHERE id = ? AND role = 'employee' AND active = 1").get(assignee_id)
    if (!emp) return res.status(400).json({ error: "Invalid assignee" })
  }
  const info = db
    .prepare("INSERT INTO subtasks (task_id, title, description, assignee_id, due_date) VALUES (?, ?, ?, ?, ?)")
    .run(t.id, title, description || null, assignee_id || null, due_date || null)
  audit(req.user.id, "create", "subtask", info.lastInsertRowid, title)
  if (assignee_id) {
    notify(assignee_id, `Sub-task "${title}" delegated to you under task "${t.title}"`, `/tasks/${t.id}`)
  }
  res.status(201).json({ id: info.lastInsertRowid })
})

app.patch("/api/subtasks/:id", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const s = db.prepare("SELECT * FROM subtasks WHERE id = ?").get(req.params.id)
  if (!s) return res.status(404).json({ error: "Sub-task not found" })
  const { title, description, assignee_id, due_date, status } = req.body || {}
  if (status === "completed") {
    return res.status(400).json({ error: "Use the complete action with a proof attachment to complete a sub-task" })
  }
  db.prepare("UPDATE subtasks SET title = ?, description = ?, assignee_id = ?, due_date = ?, status = ? WHERE id = ?").run(
    title ?? s.title, description ?? s.description,
    assignee_id === undefined ? s.assignee_id : assignee_id,
    due_date === undefined ? s.due_date : due_date,
    status ?? s.status, s.id
  )
  audit(req.user.id, "update", "subtask", s.id)
  if (assignee_id && assignee_id !== s.assignee_id) {
    const t = db.prepare("SELECT title FROM tasks WHERE id = ?").get(s.task_id)
    notify(assignee_id, `Sub-task "${s.title}" delegated to you under task "${t.title}"`, `/tasks/${s.task_id}`)
  }
  refreshTaskStatus(s.task_id)
  res.json({ ok: true })
})

// Complete a sub-task: proof attachment is MANDATORY.
app.post("/api/subtasks/:id/complete", authRequired, roleRequired("admin", "employee"), upload.single("proof"), (req, res) => {
  const s = db.prepare("SELECT * FROM subtasks WHERE id = ?").get(req.params.id)
  if (!s) return res.status(404).json({ error: "Sub-task not found" })
  if (s.status === "completed") return res.status(400).json({ error: "Sub-task is already completed" })
  if (!req.file) {
    return res.status(400).json({ error: "Proof of completion attachment is mandatory to complete a sub-task" })
  }
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(s.task_id)
  const docId = saveDocument(req.file, {
    client_id: t.client_id, task_id: t.id, subtask_id: s.id, request_id: null,
    uploaded_by: req.user.id, kind: "proof",
  })
  db.prepare("UPDATE subtasks SET status = 'completed', proof_document_id = ?, completed_at = datetime('now') WHERE id = ?").run(docId, s.id)
  audit(req.user.id, "complete", "subtask", s.id, s.title)
  if (t.owner_id && t.owner_id !== req.user.id) {
    notify(t.owner_id, `Sub-task "${s.title}" completed with proof — please review task "${t.title}"`, `/tasks/${t.id}`)
  }
  refreshTaskStatus(t.id)
  res.json({ ok: true })
})

// Complete the main task: all sub-tasks must be completed; final documents mandatory.
app.post("/api/tasks/:id/complete", authRequired, roleRequired("admin", "employee"), upload.array("documents", 10), (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  if (t.status === "completed") return res.status(400).json({ error: "Task is already completed" })
  if (req.user.role === "employee" && t.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the TL/owner of the task (or admin) can complete it" })
  }
  const pending = db
    .prepare("SELECT COUNT(*) AS c FROM subtasks WHERE task_id = ? AND status != 'completed'")
    .get(t.id).c
  if (pending > 0) {
    return res.status(400).json({ error: `${pending} sub-task(s) are not yet completed. All sub-tasks must be completed first.` })
  }
  const existingFinal = db
    .prepare("SELECT COUNT(*) AS c FROM documents WHERE task_id = ? AND kind = 'final'")
    .get(t.id).c
  if ((!req.files || req.files.length === 0) && existingFinal === 0) {
    return res.status(400).json({ error: "Attaching at least one completion document is mandatory to complete the task" })
  }
  for (const f of req.files || []) {
    saveDocument(f, { client_id: t.client_id, task_id: t.id, subtask_id: null, request_id: null, uploaded_by: req.user.id, kind: "final" })
  }
  db.prepare("UPDATE tasks SET status = 'completed', completed_at = datetime('now'), review_notes = ? WHERE id = ?")
    .run(req.body?.review_notes || t.review_notes, t.id)
  audit(req.user.id, "complete", "task", t.id, t.title)

  const newTaskId = createNextRecurrence(t)
  if (newTaskId && t.owner_id) {
    notify(t.owner_id, `Recurring task "${t.title}" (${t.frequency}) has been created for the next period`, `/tasks/${newTaskId}`)
  }
  const clientUser = db.prepare("SELECT id FROM users WHERE client_id = ? AND role = 'client'").get(t.client_id)
  if (clientUser) {
    notify(clientUser.id, `Your task "${t.title}" has been completed. Final documents are available for download.`, `/tasks/${t.id}`)
  }
  res.json({ ok: true, nextRecurringTaskId: newTaskId })
})

// ---------------- Document requests ----------------

app.post("/api/tasks/:id/document-requests", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  const { items, subtask_id } = req.body || {}
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Provide a list of required documents" })
  }
  const insert = db.prepare(
    "INSERT INTO document_requests (task_id, subtask_id, client_id, requested_by, item_name) VALUES (?, ?, ?, ?, ?)"
  )
  const tx = db.transaction(() => {
    for (const item of items) insert.run(t.id, subtask_id || null, t.client_id, req.user.id, item)
  })
  tx()
  if (subtask_id) db.prepare("UPDATE subtasks SET status = 'pending_from_client' WHERE id = ?").run(subtask_id)
  audit(req.user.id, "request_documents", "task", t.id, items.join("; "))
  refreshTaskStatus(t.id)

  const client = db.prepare("SELECT * FROM clients WHERE id = ?").get(t.client_id)
  const clientUser = db.prepare("SELECT id, email, name FROM users WHERE client_id = ? AND role = 'client'").get(t.client_id)
  if (clientUser) {
    notify(clientUser.id, `Documents requested for task "${t.title}": ${items.join(", ")}`, `/requests`)
    sendEmail({
      to: clientUser.email,
      subject: `Documents required — ${t.title}`,
      text: `Dear ${clientUser.name},\n\nFor your task "${t.title}", please upload the following documents on the client portal:\n\n${items.map((i) => `- ${i}`).join("\n")}\n\nPortal: ${PORTAL_URL}\n\n${FIRM_NAME}`,
    })
  }
  res.status(201).json({ ok: true, client: client.name, items })
})

app.get("/api/document-requests", authRequired, (req, res) => {
  let rows
  const base = `
    SELECT r.*, t.title AS task_title, c.name AS client_name, u.name AS requested_by_name,
      (SELECT d.id FROM documents d WHERE d.request_id = r.id ORDER BY d.id DESC LIMIT 1) AS uploaded_document_id,
      (SELECT d.original_name FROM documents d WHERE d.request_id = r.id ORDER BY d.id DESC LIMIT 1) AS uploaded_file_name
    FROM document_requests r
    JOIN tasks t ON t.id = r.task_id
    JOIN clients c ON c.id = r.client_id
    JOIN users u ON u.id = r.requested_by`
  if (req.user.role === "client") {
    rows = db.prepare(`${base} WHERE r.client_id = ? ORDER BY r.status, r.created_at DESC`).all(req.user.client_id)
  } else if (req.user.role === "admin") {
    rows = db.prepare(`${base} ORDER BY r.created_at DESC`).all()
  } else {
    rows = db.prepare(`${base} WHERE r.requested_by = ? OR t.owner_id = ? ORDER BY r.created_at DESC`).all(req.user.id, req.user.id)
  }
  res.json(rows)
})

// Client uploads a document against a request item.
app.post("/api/document-requests/:id/upload", authRequired, roleRequired("client"), upload.single("file"), (req, res) => {
  const r = db.prepare("SELECT * FROM document_requests WHERE id = ?").get(req.params.id)
  if (!r) return res.status(404).json({ error: "Document request not found" })
  if (r.client_id !== req.user.client_id) {
    return res.status(403).json({ error: "You do not have permission for this action" })
  }
  if (!req.file) return res.status(400).json({ error: "No file uploaded" })
  const docId = saveDocument(req.file, {
    client_id: r.client_id, task_id: r.task_id, subtask_id: r.subtask_id,
    request_id: r.id, uploaded_by: req.user.id, kind: "client_upload",
  })
  db.prepare("UPDATE document_requests SET status = 'uploaded' WHERE id = ?").run(r.id)
  if (r.subtask_id) db.prepare("UPDATE subtasks SET status = 'in_progress' WHERE id = ? AND status = 'pending_from_client'").run(r.subtask_id)
  audit(req.user.id, "upload", "document", docId, r.item_name)
  refreshTaskStatus(r.task_id)
  const t = db.prepare("SELECT title FROM tasks WHERE id = ?").get(r.task_id)
  notify(r.requested_by, `Client uploaded "${req.file.originalname}" for requested item "${r.item_name}" (task "${t.title}")`, `/tasks/${r.task_id}`)
  res.json({ ok: true, documentId: docId })
})

// Staff rejects an uploaded document and requests re-upload from client.
app.post("/api/document-requests/:id/reject", authRequired, roleRequired("admin", "employee"), (req, res) => {
  const r = db.prepare("SELECT * FROM document_requests WHERE id = ?").get(req.params.id)
  if (!r) return res.status(404).json({ error: "Document request not found" })
  const { reason } = req.body || {}
  db.prepare("UPDATE document_requests SET status = 'pending' WHERE id = ?").run(r.id)
  if (r.subtask_id) {
    db.prepare("UPDATE subtasks SET status = 'pending_from_client' WHERE id = ? AND status != 'completed'").run(r.subtask_id)
  }
  audit(req.user.id, "reject_document", "task", r.task_id, `${r.item_name}${reason ? ` — ${reason}` : ""}`)
  refreshTaskStatus(r.task_id)
  const t = db.prepare("SELECT title FROM tasks WHERE id = ?").get(r.task_id)
  const clientUser = db.prepare("SELECT id, email, name FROM users WHERE client_id = ? AND role = 'client'").get(r.client_id)
  if (clientUser) {
    notify(
      clientUser.id,
      `Re-upload requested for "${r.item_name}" on "${t.title}"${reason ? `: ${reason}` : ""}`,
      `/requests`
    )
    sendEmail({
      to: clientUser.email,
      subject: `Re-upload required — ${r.item_name}`,
      text: `Dear ${clientUser.name},\n\nPlease re-upload "${r.item_name}" for "${t.title}".${reason ? `\nRemarks: ${reason}` : ""}\n\nPortal: ${PORTAL_URL}\n\n${FIRM_NAME}`,
    })
  }
  res.json({ ok: true })
})

// Staff attaches working paper / document directly to a task.
app.post("/api/tasks/:id/documents", authRequired, roleRequired("admin", "employee"), upload.single("file"), (req, res) => {
  const t = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)
  if (!t) return res.status(404).json({ error: "Task not found" })
  if (!req.file) return res.status(400).json({ error: "No file uploaded" })
  const kind = ["proof", "other"].includes(req.body?.kind) ? req.body.kind : "other"
  const docId = saveDocument(req.file, {
    client_id: t.client_id,
    task_id: t.id,
    subtask_id: null,
    request_id: null,
    uploaded_by: req.user.id,
    kind,
  })
  audit(req.user.id, "upload", "task", t.id, req.file.originalname)
  res.status(201).json({ ok: true, documentId: docId })
})

// ---------------- Documents ----------------

app.get("/api/documents", authRequired, (req, res) => {
  const base = `
    SELECT d.id, d.client_id, d.task_id, d.subtask_id, d.request_id, d.original_name, d.mime_type, d.size, d.kind, d.created_at,
      c.name AS client_name, t.title AS task_title, u.name AS uploaded_by_name
    FROM documents d
    JOIN clients c ON c.id = d.client_id
    LEFT JOIN tasks t ON t.id = d.task_id
    JOIN users u ON u.id = d.uploaded_by`
  let rows
  if (req.user.role === "admin") {
    rows = db.prepare(`${base} ORDER BY d.id DESC LIMIT 300`).all()
  } else if (req.user.role === "employee") {
    rows = db
      .prepare(
        `${base}
         WHERE t.owner_id = ? OR EXISTS (SELECT 1 FROM subtasks s WHERE s.task_id = t.id AND s.assignee_id = ?)
         ORDER BY d.id DESC LIMIT 300`
      )
      .all(req.user.id, req.user.id)
  } else {
    rows = db
      .prepare(`${base} WHERE d.client_id = ? AND d.kind IN ('final', 'client_upload') ORDER BY d.id DESC LIMIT 300`)
      .all(req.user.client_id)
  }
  res.json(rows)
})

app.get("/api/documents/:id/download", authRequired, (req, res) => {
  const d = db.prepare("SELECT * FROM documents WHERE id = ?").get(req.params.id)
  if (!d) return res.status(404).json({ error: "Document not found" })
  if (req.user.role === "client") {
    if (d.client_id !== req.user.client_id || (d.kind !== "final" && d.kind !== "client_upload")) {
      return res.status(403).json({ error: "You do not have permission for this action" })
    }
  }
  if (req.user.role === "employee") {
    const visible = db
      .prepare(
        `SELECT 1 FROM tasks t LEFT JOIN subtasks s ON s.task_id = t.id
         WHERE t.id = ? AND (t.owner_id = ? OR s.assignee_id = ?) LIMIT 1`
      )
      .get(d.task_id, req.user.id, req.user.id)
    if (!visible) return res.status(403).json({ error: "You do not have permission for this action" })
  }
  const filePath = path.join(UPLOADS_DIR, d.stored_name)
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "File missing on server" })
  res.download(filePath, d.original_name)
})

// ---------------- Notifications ----------------

app.get("/api/notifications", authRequired, (req, res) => {
  const rows = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50")
    .all(req.user.id)
  res.json(rows)
})

app.post("/api/notifications/read-all", authRequired, (req, res) => {
  db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").run(req.user.id)
  res.json({ ok: true })
})

// ---------------- Dashboards ----------------

app.get("/api/dashboard", authRequired, (req, res) => {
  if (req.user.role === "admin") {
    const count = (sql, ...args) => db.prepare(sql).get(...args).c
    res.json({
      role: "admin",
      clients: count("SELECT COUNT(*) AS c FROM clients WHERE active = 1"),
      employees: count("SELECT COUNT(*) AS c FROM users WHERE role = 'employee' AND active = 1"),
      tasksByStatus: db.prepare("SELECT status, COUNT(*) AS count FROM tasks GROUP BY status").all(),
      tasksByCategory: db
        .prepare("SELECT COALESCE(NULLIF(TRIM(category), ''), 'General') AS category, COUNT(*) AS count FROM tasks GROUP BY COALESCE(NULLIF(TRIM(category), ''), 'General') ORDER BY count DESC")
        .all(),
      dueThisWeek: count("SELECT COUNT(*) AS c FROM tasks WHERE due_date BETWEEN date('now') AND date('now', '+7 days') AND status != 'completed'"),
      dueSoon: db
        .prepare(
          `SELECT t.id, t.title, t.due_date, t.priority, c.name AS client_name
           FROM tasks t JOIN clients c ON c.id = t.client_id
           WHERE t.status != 'completed' AND t.due_date IS NOT NULL
           ORDER BY t.due_date LIMIT 5`
        )
        .all(),
      overdue: count("SELECT COUNT(*) AS c FROM tasks WHERE due_date < date('now') AND status != 'completed'"),
      workload: db.prepare(
        `SELECT u.name, u.designation,
           COUNT(CASE WHEN t.status != 'completed' THEN 1 END) AS open_tasks,
           COUNT(CASE WHEN t.status = 'completed' THEN 1 END) AS completed_tasks
         FROM users u LEFT JOIN tasks t ON t.owner_id = u.id
         WHERE u.role = 'employee' AND u.active = 1 GROUP BY u.id ORDER BY u.name`
      ).all(),
      recentActivity: db.prepare(
        `SELECT a.*, u.name AS user_name FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
         ORDER BY a.id DESC LIMIT 15`
      ).all(),
    })
  } else if (req.user.role === "employee") {
    const uid = req.user.id
    res.json({
      role: "employee",
      ownedOpen: db.prepare("SELECT COUNT(*) AS c FROM tasks WHERE owner_id = ? AND status != 'completed'").get(uid).c,
      mySubtasks: db.prepare("SELECT COUNT(*) AS c FROM subtasks WHERE assignee_id = ? AND status != 'completed'").get(uid).c,
      dueSoon: db.prepare(
        `SELECT t.id, t.title, t.due_date, t.priority, c.name AS client_name FROM tasks t JOIN clients c ON c.id = t.client_id
         WHERE t.owner_id = ? AND t.status != 'completed' AND t.due_date IS NOT NULL
         ORDER BY t.due_date LIMIT 5`
      ).all(uid),
      mySubtaskList: db.prepare(
        `SELECT s.id, s.title, s.status, s.due_date, t.id AS task_id, t.title AS task_title, c.name AS client_name
         FROM subtasks s JOIN tasks t ON t.id = s.task_id JOIN clients c ON c.id = t.client_id
         WHERE s.assignee_id = ? AND s.status != 'completed' ORDER BY s.due_date LIMIT 10`
      ).all(uid),
      underReview: db.prepare("SELECT COUNT(*) AS c FROM tasks WHERE owner_id = ? AND status = 'under_review'").get(uid).c,
    })
  } else {
    const manager = db
      .prepare(
        `SELECT DISTINCT u.name, u.email, u.phone FROM tasks t
         JOIN users u ON u.id = t.owner_id
         WHERE t.client_id = ? LIMIT 1`
      )
      .get(req.user.client_id) ||
      db.prepare("SELECT name, email, phone FROM users WHERE role = 'employee' AND designation = 'TL' AND active = 1 LIMIT 1").get() ||
      null
    res.json({
      role: "client",
      tasksByStatus: db.prepare("SELECT status, COUNT(*) AS count FROM tasks WHERE client_id = ? GROUP BY status").all(req.user.client_id),
      tasksByCategory: db
        .prepare("SELECT COALESCE(NULLIF(TRIM(category), ''), 'General') AS category, COUNT(*) AS count FROM tasks WHERE client_id = ? GROUP BY COALESCE(NULLIF(TRIM(category), ''), 'General') ORDER BY count DESC")
        .all(req.user.client_id),
      pendingRequests: db.prepare(
        `SELECT r.id, r.item_name, r.created_at, r.task_id, t.title AS task_title
         FROM document_requests r JOIN tasks t ON t.id = r.task_id
         WHERE r.client_id = ? AND r.status = 'pending' ORDER BY r.created_at`
      ).all(req.user.client_id),
      recentTasks: db.prepare(
        "SELECT id, title, category, status, due_date, completed_at FROM tasks WHERE client_id = ? ORDER BY created_at DESC LIMIT 6"
      ).all(req.user.client_id),
      manager,
    })
  }
})

// ---------------- Audit logs (admin) ----------------

app.get("/api/audit-logs", authRequired, roleRequired("admin"), (_req, res) => {
  const rows = db.prepare(
    `SELECT a.*, u.name AS user_name FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.id DESC LIMIT 200`
  ).all()
  res.json(rows)
})

app.post("/api/admin/reset-demo", authRequired, roleRequired("admin"), (_req, res) => {
  resetDemoData()
  res.json({ ok: true })
})

app.use((err, _req, res, _next) => {
  console.error(err)
  if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ error: "File too large (max 25 MB)" })
  res.status(500).json({ error: "Something went wrong on the server" })
})

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`CA Work Tracker API running on http://localhost:${PORT}`)
  })
}

export default app
