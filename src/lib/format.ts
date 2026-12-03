import type { Frequency, SubtaskStatus, TaskStatus } from "./types"

export const STATUS_LABELS: Record<TaskStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  pending_from_client: "Pending from Client",
  under_review: "Under Review",
  completed: "Completed",
}

export const STATUS_COLORS: Record<TaskStatus, string> = {
  not_started: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  in_progress: "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300",
  pending_from_client: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300",
  under_review: "bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300",
  completed: "bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300",
}

export const SUBTASK_STATUS_LABELS: Record<SubtaskStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  pending_from_client: "Pending from Client",
  completed: "Completed",
}

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  "one-time": "One-time",
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
}

export const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300",
  medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300",
  low: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
}

export const KIND_LABELS: Record<string, string> = {
  client_upload: "From Client",
  proof: "Work Proof",
  final: "Final / Deliverable",
  other: "Document",
}

export function formatDate(d?: string | null) {
  if (!d) return "—"
  const date = d.includes("T") || d.includes(" ") ? new Date(d.replace(" ", "T")) : new Date(d + "T00:00:00")
  if (Number.isNaN(date.getTime())) return d
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}

export function formatDateTime(d?: string | null) {
  if (!d) return "—"
  const date = new Date(d.replace(" ", "T"))
  if (Number.isNaN(date.getTime())) return d
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function isOverdue(due?: string | null, status?: string) {
  if (!due || status === "completed") return false
  return due < new Date().toISOString().slice(0, 10)
}

export function formatFileSize(bytes?: number | null) {
  if (!bytes || bytes <= 0) return "—"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function getInitials(name?: string | null) {
  if (!name) return "U"
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")
}

export function formatTaskCode(id: number) {
  return `CA-${1000 + id}`
}
