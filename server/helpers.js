import jwt from "jsonwebtoken"
import { db } from "./db.js"

export const JWT_SECRET = process.env.JWT_SECRET || "ca-work-tracker-dev-secret-change-in-production"

export function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, name: user.name, email: user.email, client_id: user.client_id },
    JWT_SECRET,
    { expiresIn: "12h" }
  )
}

export function authRequired(req, res, next) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: "Authentication required" })
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" })
  }
}

export function roleRequired(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have permission for this action" })
    }
    next()
  }
}

export function audit(userId, action, entity, entityId, detail) {
  db.prepare(
    "INSERT INTO audit_logs (user_id, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)"
  ).run(userId, action, entity, entityId, detail || null)
}

export function notify(userId, message, link) {
  if (!userId) return
  db.prepare("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)").run(
    userId,
    message,
    link || null
  )
}

function toLocalDateStr(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function todayStr() {
  return toLocalDateStr(new Date())
}

export function addFrequency(dateStr, frequency) {
  const d = dateStr ? new Date(dateStr + "T00:00:00") : new Date()
  switch (frequency) {
    case "weekly":
      d.setDate(d.getDate() + 7)
      break
    case "monthly":
      d.setMonth(d.getMonth() + 1)
      break
    case "quarterly":
      d.setMonth(d.getMonth() + 3)
      break
    case "yearly":
      d.setFullYear(d.getFullYear() + 1)
      break
    default:
      return null
  }
  return toLocalDateStr(d)
}

// After a task is completed, refresh its status rollup and create the next
// recurring instance when the task has a frequency.
export function createNextRecurrence(task) {
  if (task.frequency === "one-time") return null
  const nextStart = addFrequency(task.start_date || todayStr(), task.frequency)
  const nextDue = addFrequency(task.due_date || todayStr(), task.frequency)
  const info = db
    .prepare(
      `INSERT INTO tasks (client_id, title, description, category, owner_id, priority, frequency,
         start_date, due_date, template_id, recurrence_parent_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      task.client_id,
      task.title,
      task.description,
      task.category,
      task.owner_id,
      task.priority,
      task.frequency,
      nextStart,
      nextDue,
      task.template_id,
      task.id,
      task.owner_id
    )
  const newTaskId = info.lastInsertRowid
  const subs = db.prepare("SELECT title, description, assignee_id FROM subtasks WHERE task_id = ?").all(task.id)
  const insertSub = db.prepare(
    "INSERT INTO subtasks (task_id, title, description, assignee_id, due_date) VALUES (?, ?, ?, ?, ?)"
  )
  for (const s of subs) insertSub.run(newTaskId, s.title, s.description, s.assignee_id, nextDue)
  return newTaskId
}
