import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { RiCheckboxCircleLine, RiDownload2Line, RiEyeLine, RiTaskLine, RiTimeLine } from "@remixicon/react"
import { api } from "@/lib/api"
import { formatTaskCode, FREQUENCY_LABELS, isOverdue, STATUS_LABELS } from "@/lib/format"
import type { Task, TaskStatus, User } from "@/lib/types"
import { PageHeader } from "@/components/common/PageHeader"
import { StatCard } from "@/components/common/StatCard"
import { TaskStatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"

const ALL_STATUSES: TaskStatus[] = ["not_started", "in_progress", "pending_from_client", "under_review", "completed"]

function downloadCsv(tasks: Task[]) {
  const headers = ["Code", "Title", "Client", "Category", "Owner", "Priority", "Frequency", "Status", "Due Date", "Completed On"]
  const escape = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`
  const rows = tasks.map((t) =>
    [
      formatTaskCode(t.id),
      t.title,
      t.client_name || "",
      t.category || "",
      t.owner_name || "Unassigned",
      t.priority,
      FREQUENCY_LABELS[t.frequency],
      STATUS_LABELS[t.status],
      t.due_date || "",
      t.completed_at || "",
    ]
      .map(escape)
      .join(",")
  )
  const csv = [headers.join(","), ...rows].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `ca-work-report-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  toast.success("CSV report exported")
}

export default function ReportsPage() {
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [employees, setEmployees] = useState<User[]>([])

  useEffect(() => {
    api.get<Task[]>("/api/tasks").then(setTasks).catch(() => setTasks([]))
    api.get<User[]>("/api/employees").then(setEmployees).catch(() => {})
  }, [])

  const stats = useMemo(() => {
    if (!tasks) return null
    const total = tasks.length
    const open = tasks.filter((t) => t.status !== "completed").length
    const underReview = tasks.filter((t) => t.status === "under_review").length
    const completed = tasks.filter((t) => t.status === "completed").length
    const overdue = tasks.filter((t) => isOverdue(t.due_date, t.status)).length

    const byStatus = ALL_STATUSES.map((s) => {
      const count = tasks.filter((t) => t.status === s).length
      return { status: s, count, pct: total > 0 ? Math.round((count / total) * 100) : 0 }
    })

    const catMap = new Map<string, number>()
    for (const t of tasks) {
      const key = t.category?.trim() || "General"
      catMap.set(key, (catMap.get(key) || 0) + 1)
    }
    const byCategory = Array.from(catMap.entries())
      .map(([category, count]) => ({ category, count, pct: total > 0 ? Math.round((count / total) * 100) : 0 }))
      .sort((a, b) => b.count - a.count)

    return { total, open, underReview, completed, overdue, byStatus, byCategory }
  }, [tasks])

  const maxWorkload = useMemo(() => {
    if (employees.length === 0) return 1
    return Math.max(1, ...employees.map((e) => (e.open_tasks ?? 0) + (e.open_subtasks ?? 0)))
  }, [employees])

  return (
    <div>
      <PageHeader
        title="Understand how work moves."
        subtitle="Status breakdown, practice service mix, and team capacity across your firm."
        actions={
          tasks && (
            <Button size="sm" variant="outline" onClick={() => downloadCsv(tasks)}>
              <RiDownload2Line className="size-4" />
              Export CSV
            </Button>
          )
        }
      />

      {!stats || !tasks ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Assignments" value={stats.total} icon={<RiTaskLine className="size-4" />} />
            <StatCard
              label="Open Work"
              value={stats.open}
              hint={`${stats.overdue} overdue`}
              tone={stats.overdue > 0 ? "warning" : "info"}
              icon={<RiTimeLine className="size-4" />}
            />
            <StatCard label="Awaiting TL Review" value={stats.underReview} tone="purple" icon={<RiEyeLine className="size-4" />} />
            <StatCard
              label="Completed & Released"
              value={stats.completed}
              tone="success"
              icon={<RiCheckboxCircleLine className="size-4" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Assignments by status</CardTitle>
                <CardDescription>Distribution across every stage of the firm workflow</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {stats.byStatus.map((row) => (
                  <div key={row.status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <TaskStatusBadge status={row.status} />
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {row.count} ({row.pct}%)
                      </span>
                    </div>
                    <Progress value={row.pct} className="h-2" />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Assignments by practice service</CardTitle>
                <CardDescription>Share of work across GST, Income Tax, Audit, TDS, and Accounting</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {stats.byCategory.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No tasks yet.</p>
                ) : (
                  stats.byCategory.map((row) => (
                    <div key={row.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{row.category}</span>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {row.count} task(s) · {row.pct}%
                        </span>
                      </div>
                      <Progress value={row.pct} className="h-2" />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Team workload</CardTitle>
                <CardDescription>Open owned parent tasks and delegated sub-tasks per active staff member</CardDescription>
              </div>
              <Button variant="outline" size="sm" render={<Link to="/employees" />}>
                Manage Team
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {employees.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No active employees found.</p>
              ) : (
                employees.map((e) => {
                  const totalOpen = (e.open_tasks ?? 0) + (e.open_subtasks ?? 0)
                  const pct = Math.round((totalOpen / maxWorkload) * 100)
                  return (
                    <div key={e.id} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-medium">{e.name}</span>{" "}
                          <span className="text-xs text-muted-foreground">({e.designation || "Junior"})</span>
                        </div>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {e.open_tasks ?? 0} owned · {e.open_subtasks ?? 0} sub-tasks
                        </span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
