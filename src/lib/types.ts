export type Role = "admin" | "employee" | "client"

export interface User {
  id: number
  email: string
  name: string
  role: Role
  phone?: string | null
  designation?: "TL" | "Junior" | null
  client_id?: number | null
  active: number
  open_tasks?: number
  open_subtasks?: number
}

export interface Client {
  id: number
  name: string
  business_name?: string | null
  contact_person?: string | null
  email: string
  phone?: string | null
  address?: string | null
  pan?: string | null
  gstin?: string | null
  engagement_type?: string | null
  active: number
  created_at: string
  open_tasks?: number
}

export interface SubtaskTemplate {
  id: number
  template_id: number
  title: string
  sort_order: number
}

export interface TaskTemplate {
  id: number
  name: string
  category?: string | null
  description?: string | null
  default_frequency: Frequency
  active: number
  subtasks: SubtaskTemplate[]
}

export type Frequency = "one-time" | "weekly" | "monthly" | "quarterly" | "yearly"

export type TaskStatus =
  | "not_started"
  | "in_progress"
  | "pending_from_client"
  | "under_review"
  | "completed"

export type SubtaskStatus = "not_started" | "in_progress" | "pending_from_client" | "completed"

export interface Subtask {
  id: number
  task_id: number
  title: string
  description?: string | null
  assignee_id?: number | null
  assignee_name?: string | null
  status: SubtaskStatus
  due_date?: string | null
  proof_document_id?: number | null
  proof_name?: string | null
  completed_at?: string | null
}

export interface Task {
  id: number
  client_id: number
  title: string
  description?: string | null
  category?: string | null
  owner_id?: number | null
  priority: "high" | "medium" | "low"
  frequency: Frequency
  start_date?: string | null
  due_date?: string | null
  status: TaskStatus
  template_id?: number | null
  review_notes?: string | null
  created_at: string
  completed_at?: string | null
  client_name?: string
  business_name?: string | null
  owner_name?: string | null
  subtask_count?: number
  subtasks_completed?: number
}

export interface TaskNote {
  id: number
  task_id: number
  user_id: number
  body: string
  is_internal: number
  created_at: string
  author_name: string
  author_role: Role
}

export interface TaskDetail extends Task {
  client: { id: number; name: string; business_name?: string | null; email: string }
  owner: { id: number; name: string; designation?: string | null } | null
  subtasks: Subtask[]
  requests: DocumentRequest[]
  documents: TaskDocument[]
  notes?: TaskNote[]
  activity?: AuditLog[]
}

export interface DocumentRequest {
  id: number
  task_id: number
  subtask_id?: number | null
  client_id: number
  requested_by: number
  item_name: string
  status: "pending" | "uploaded"
  created_at: string
  task_title?: string
  client_name?: string
  requested_by_name?: string
  uploaded_document_id?: number | null
  uploaded_file_name?: string | null
}

export interface TaskDocument {
  id: number
  original_name: string
  kind: "client_upload" | "proof" | "final" | "other"
  size?: number | null
  created_at: string
  uploaded_by_name?: string
}

export interface VaultDocument extends TaskDocument {
  client_id: number
  task_id?: number | null
  subtask_id?: number | null
  request_id?: number | null
  mime_type?: string | null
  client_name: string
  task_title?: string | null
}

export interface AuditLog {
  id: number
  user_id?: number | null
  user_name?: string | null
  action: string
  entity: string
  entity_id?: number | null
  detail?: string | null
  created_at: string
}

export interface AppNotification {
  id: number
  message: string
  link?: string | null
  read: number
  created_at: string
}
