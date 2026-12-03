import type { AuditLog, TaskStatus } from "@/lib/types"

export interface StatusCount {
  status: TaskStatus
  count: number
}

export interface CategoryCount {
  category: string
  count: number
}

export interface DueSoonItem {
  id: number
  title: string
  due_date?: string | null
  priority?: "high" | "medium" | "low"
  client_name: string
}

export interface AdminDashboardData {
  role: "admin"
  clients: number
  employees: number
  tasksByStatus: StatusCount[]
  tasksByCategory?: CategoryCount[]
  dueThisWeek?: number
  dueSoon?: DueSoonItem[]
  overdue: number
  workload: { name: string; designation?: string | null; open_tasks: number; completed_tasks: number }[]
  recentActivity: AuditLog[]
}

export interface EmployeeDashboardData {
  role: "employee"
  ownedOpen: number
  mySubtasks: number
  underReview: number
  dueSoon: DueSoonItem[]
  mySubtaskList: {
    id: number
    title: string
    status: "not_started" | "in_progress" | "pending_from_client" | "completed"
    due_date?: string | null
    task_id: number
    task_title: string
    client_name: string
  }[]
}

export interface ClientDashboardData {
  role: "client"
  tasksByStatus: StatusCount[]
  tasksByCategory?: CategoryCount[]
  pendingRequests: { id: number; item_name: string; created_at: string; task_id: number; task_title: string }[]
  recentTasks: {
    id: number
    title: string
    category?: string | null
    status: TaskStatus
    due_date?: string | null
    completed_at?: string | null
  }[]
  manager?: { name: string; email: string; phone?: string | null } | null
}

export type DashboardData = AdminDashboardData | EmployeeDashboardData | ClientDashboardData

export function statusCount(rows: StatusCount[] = [], status: TaskStatus) {
  return rows.find((r) => r.status === status)?.count ?? 0
}
