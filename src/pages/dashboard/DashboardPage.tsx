import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  RiAddLine,
  RiCalendarEventLine,
  RiCalendarLine,
  RiCloseLine,
  RiDownload2Line,
  RiFilter3Line,
  RiFolderUploadLine,
  RiUserAddLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatDate, formatTaskCode, FREQUENCY_LABELS, STATUS_LABELS } from "@/lib/format"
import type { Task } from "@/lib/types"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { TaskDetailDrawer } from "@/pages/tasks/components/TaskDetailDrawer"
import { toast } from "sonner"
import { AdminDashboard } from "./components/AdminDashboard"
import { ClientDashboard } from "./components/ClientDashboard"
import { EmployeeDashboard } from "./components/EmployeeDashboard"
import type { DashboardData } from "./types"

function toIsoDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function exportTasksCsv(tasks: Task[]) {
  const headers = ["Code", "Title", "Client", "Category", "Owner", "Priority", "Frequency", "Status", "Due Date"]
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`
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
    ]
      .map(esc)
      .join(",")
  )
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `cawork-summary-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  toast.success("CSV exported")
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [drawerTaskId, setDrawerTaskId] = useState<number | null>(null)
  const [focusDate, setFocusDate] = useState<Date | undefined>(undefined)
  const [datePopoverOpen, setDatePopoverOpen] = useState(false)

  const load = useCallback(() => {
    api.get<DashboardData>("/api/dashboard").then(setData).catch(() => {})
    if (user?.role !== "client") {
      api.get<Task[]>("/api/tasks").then(setTasks).catch(() => {})
    }
  }, [user?.role])

  useEffect(() => {
    load()
    const timer = setInterval(load, 25000)
    return () => clearInterval(timer)
  }, [load])

  const focusIso = focusDate ? toIsoDate(focusDate) : null

  const scopedTasks = useMemo(() => {
    if (!focusIso) return tasks
    return tasks.filter((t) => !!t.due_date && t.due_date <= focusIso)
  }, [tasks, focusIso])

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  })

  const subtitles: Record<string, string> = {
    admin: "Clients, compliance deadlines, team workload, and evidence-backed delivery in one workspace.",
    employee: "Your owned assignments, delegated sub-tasks, and upcoming deadlines.",
    client: "Real-time visibility of your compliance engagements, document requests, and released deliverables.",
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-gradient-to-r from-card via-card to-secondary/50 p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {user?.role === "client" ? "Your Client Portal" : todayLabel}
              </span>
              <Badge variant="secondary" className="font-mono text-[10px]">
                FY 2026–27
              </Badge>
              <Badge variant="outline" className="text-[10px] capitalize">
                {user?.role === "employee" && user?.designation ? `${user.designation} Workspace` : `${user?.role} Portal`}
              </Badge>
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              {user?.role === "client" ? `Welcome, ${user?.name || "Client"}.` : "A clear view of your practice."}
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">{subtitles[user?.role || "client"]}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user?.role !== "client" && (
              <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <PopoverTrigger
                        render={
                          <Button variant={focusIso ? "secondary" : "outline"} size="sm" className="gap-1.5">
                            <RiCalendarEventLine className="size-4 text-primary" />
                            <span>{focusIso ? `Due ≤ ${formatDate(focusIso)}` : "Filter Due Date"}</span>
                          </Button>
                        }
                      />
                    }
                  />
                  <TooltipContent side="bottom">Filter overview by target statutory due date</TooltipContent>
                </Tooltip>
                <PopoverContent align="end" className="w-auto p-2">
                  <Calendar
                    mode="single"
                    selected={focusDate}
                    onSelect={(date) => {
                      setFocusDate(date)
                      setDatePopoverOpen(false)
                    }}
                  />
                  {focusDate && (
                    <div className="mt-2 flex justify-end border-t pt-2">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          setFocusDate(undefined)
                          setDatePopoverOpen(false)
                        }}
                      >
                        <RiCloseLine className="size-3.5" />
                        Reset date filter
                      </Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            )}

            {user?.role === "admin" ? (
              <ButtonGroup>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => exportTasksCsv(scopedTasks)}
                        disabled={scopedTasks.length === 0}
                      >
                        <RiDownload2Line className="size-4" />
                        Export
                      </Button>
                    }
                  />
                  <TooltipContent side="bottom">Download visible assignments as CSV</TooltipContent>
                </Tooltip>
                <Button variant="outline" size="sm" render={<Link to="/clients" />}>
                  <RiUserAddLine className="size-4" />
                  Onboard Client
                </Button>
                <Button size="sm" render={<Link to="/tasks?create=1" />}>
                  <RiAddLine className="size-4" />
                  Create Task
                </Button>
              </ButtonGroup>
            ) : user?.role === "employee" ? (
              <ButtonGroup>
                <Button variant="outline" size="sm" render={<Link to="/calendar" />}>
                  <RiCalendarLine className="size-4" />
                  Calendar
                </Button>
                <Button size="sm" render={<Link to="/tasks?create=1" />}>
                  <RiAddLine className="size-4" />
                  New Task
                </Button>
              </ButtonGroup>
            ) : (
              <ButtonGroup>
                <Button variant="outline" size="sm" render={<Link to="/documents" />}>
                  Deliverables Vault
                </Button>
                <Button size="sm" render={<Link to="/requests" />}>
                  <RiFolderUploadLine className="size-4" />
                  Upload Documents
                </Button>
              </ButtonGroup>
            )}
          </div>
        </div>
      </section>

      {focusIso && user?.role !== "client" && (
        <Alert className="border-primary/30 bg-secondary/50">
          <RiFilter3Line className="size-4 text-primary" />
          <AlertTitle>Due Date Scope Active</AlertTitle>
          <AlertDescription>
            Showing {scopedTasks.length} assignment{scopedTasks.length === 1 ? "" : "s"} due on or before{" "}
            <strong className="text-foreground">{formatDate(focusIso)}</strong> in Work Overview.
          </AlertDescription>
          <AlertAction>
            <Button size="xs" variant="outline" onClick={() => setFocusDate(undefined)}>
              Clear Filter
            </Button>
          </AlertAction>
        </Alert>
      )}

      {!data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-80 rounded-xl lg:col-span-8" />
            <Skeleton className="h-80 rounded-xl lg:col-span-4" />
          </div>
        </div>
      ) : (
        <>
          {data.role === "admin" && (
            <AdminDashboard data={data} tasks={scopedTasks} onOpenTask={(id) => setDrawerTaskId(id)} />
          )}
          {data.role === "employee" && (
            <EmployeeDashboard data={data} tasks={scopedTasks} onOpenTask={(id) => setDrawerTaskId(id)} />
          )}
          {data.role === "client" && (
            <ClientDashboard data={data} onOpenTask={(id) => setDrawerTaskId(id)} />
          )}
        </>
      )}

      <TaskDetailDrawer
        taskId={drawerTaskId}
        onClose={() => setDrawerTaskId(null)}
        onSelectTask={(nextId) => setDrawerTaskId(nextId)}
        onChanged={load}
      />
    </div>
  )
}
