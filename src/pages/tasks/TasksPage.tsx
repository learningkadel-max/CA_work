import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import type { LegacyColumnDef } from "@tanstack/react-table/legacy"
import {
  RiAddLine,
  RiAlertLine,
  RiCalendarLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiFilter3Line,
  RiLayoutGridLine,
  RiLayoutRightLine,
  RiTableLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatDate, formatTaskCode, isOverdue } from "@/lib/format"
import type { Task } from "@/lib/types"
import { DataTable } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { FrequencyBadge, PriorityBadge, TaskStatusBadge } from "@/components/common/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "@/components/ui/context-menu"
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from "@/components/ui/menubar"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toast } from "sonner"
import { CreateTaskDialog } from "./components/CreateTaskDialog"
import { TaskDetailDrawer } from "./components/TaskDetailDrawer"
import { TaskKanbanBoard } from "./components/TaskKanbanBoard"

export default function TasksPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [tab, setTab] = useState("open")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [recurringOnly, setRecurringOnly] = useState(false)
  const [view, setView] = useState<"table" | "board">("table")
  const [showCreate, setShowCreate] = useState(false)
  const [drawerTaskId, setDrawerTaskId] = useState<number | null>(null)

  const initialClientId = searchParams.get("clientId") || undefined
  const initialTemplateId = searchParams.get("templateId") || undefined
  const filterClientId = searchParams.get("filterClient") || undefined
  const createOpen = showCreate || searchParams.get("create") === "1"

  const load = useCallback(() => {
    api.get<Task[]>("/api/tasks").then(setTasks).catch(() => setTasks([]))
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 20000)
    return () => clearInterval(timer)
  }, [load])

  const categories = useMemo(() => {
    if (!tasks) return ["all"]
    return ["all", ...Array.from(new Set(tasks.map((t) => t.category || "General")))]
  }, [tasks])

  const filtered = useMemo(() => {
    if (!tasks) return []
    let base = tasks
    if (filterClientId) base = base.filter((t) => String(t.client_id) === filterClientId)
    if (categoryFilter !== "all") base = base.filter((t) => (t.category || "General") === categoryFilter)
    if (overdueOnly) base = base.filter((t) => isOverdue(t.due_date, t.status))
    if (recurringOnly) base = base.filter((t) => t.frequency !== "one-time")
    switch (tab) {
      case "open":
        return base.filter((t) => t.status !== "completed")
      case "under_review":
        return base.filter((t) => t.status === "under_review")
      case "pending_from_client":
        return base.filter((t) => t.status === "pending_from_client")
      case "completed":
        return base.filter((t) => t.status === "completed")
      default:
        return base
    }
  }, [tasks, tab, categoryFilter, filterClientId, overdueOnly, recurringOnly])

  const counts = useMemo(() => {
    if (!tasks) return { open: 0, under_review: 0, pending_from_client: 0, completed: 0, all: 0 }
    return {
      open: tasks.filter((t) => t.status !== "completed").length,
      under_review: tasks.filter((t) => t.status === "under_review").length,
      pending_from_client: tasks.filter((t) => t.status === "pending_from_client").length,
      completed: tasks.filter((t) => t.status === "completed").length,
      all: tasks.length,
    }
  }, [tasks])

  const columns = useMemo<LegacyColumnDef<Task, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Assignment",
        cell: ({ row }) => {
          const t = row.original
          const overdue = isOverdue(t.due_date, t.status)
          return (
            <div className="min-w-48 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                  {formatTaskCode(t.id)}
                </span>
                <span className="font-medium text-foreground">{t.title}</span>
                {overdue && (
                  <Badge variant="destructive" className="gap-0.5 px-1.5 text-[10px]">
                    <RiAlertLine className="size-2.5" />
                    Overdue
                  </Badge>
                )}
              </div>
              {t.category && <div className="text-xs text-muted-foreground">{t.category}</div>}
            </div>
          )
        },
      },
      {
        accessorKey: "client_name",
        header: "Client",
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.client_name}</div>
            {row.original.business_name && (
              <div className="text-xs text-muted-foreground">{row.original.business_name}</div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "owner_name",
        header: "Owner",
        cell: ({ row }) => <span className="text-sm">{row.original.owner_name || "Unassigned"}</span>,
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
      },
      {
        accessorKey: "frequency",
        header: "Frequency",
        cell: ({ row }) => <FrequencyBadge frequency={row.original.frequency} />,
      },
      {
        accessorKey: "due_date",
        header: "Due Date",
        cell: ({ row }) => {
          const overdue = isOverdue(row.original.due_date, row.original.status)
          return (
            <span className={`text-sm tabular-nums ${overdue ? "font-semibold text-destructive" : ""}`}>
              {formatDate(row.original.due_date)}
            </span>
          )
        },
      },
      {
        id: "progress",
        header: "Sub-tasks",
        accessorFn: (r) => `${r.subtasks_completed ?? 0}/${r.subtask_count ?? 0}`,
        cell: ({ row }) => {
          const total = row.original.subtask_count ?? 0
          const done = row.original.subtasks_completed ?? 0
          const pct = total > 0 ? Math.round((done / total) * 100) : 0
          return (
            <div className="w-28 space-y-1">
              <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                <span>
                  {done}/{total}
                </span>
                <span>{pct}%</span>
              </div>
              <Progress value={pct} className="h-1.5" />
            </div>
          )
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <TaskStatusBadge status={row.original.status} />,
      },
    ],
    []
  )

  const closeCreate = (v: boolean) => {
    setShowCreate(v)
    if (!v && searchParams.has("create")) {
      searchParams.delete("create")
      searchParams.delete("clientId")
      searchParams.delete("templateId")
      setSearchParams(searchParams, { replace: true })
    }
  }

  return (
    <div>
      <PageHeader
        title={user?.role === "client" ? "My Services" : "Move every assignment forward."}
        subtitle={
          user?.role === "client"
            ? "Click any assignment to view live milestones, pending uploads, and completion documents."
            : "Click any assignment to open the workspace drawer — assign TLs, delegate sub-tasks, and close with proof."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Menubar className="hidden bg-card md:flex">
              <MenubarMenu>
                <MenubarTrigger className="gap-1 text-xs">
                  <RiFilter3Line className="size-3.5 text-primary" />
                  Filters
                </MenubarTrigger>
                <MenubarContent>
                  <MenubarCheckboxItem checked={overdueOnly} onCheckedChange={setOverdueOnly}>
                    Overdue Only
                  </MenubarCheckboxItem>
                  <MenubarCheckboxItem checked={recurringOnly} onCheckedChange={setRecurringOnly}>
                    Recurring Schedules Only
                  </MenubarCheckboxItem>
                  <MenubarSeparator />
                  <MenubarItem
                    onClick={() => {
                      setOverdueOnly(false)
                      setRecurringOnly(false)
                      setCategoryFilter("all")
                      setTab("open")
                    }}
                  >
                    Reset All Filters
                  </MenubarItem>
                </MenubarContent>
              </MenubarMenu>
              <MenubarMenu>
                <MenubarTrigger className="text-xs">View</MenubarTrigger>
                <MenubarContent>
                  <MenubarItem onClick={() => setView("table")}>Table Pipeline</MenubarItem>
                  <MenubarItem onClick={() => setView("board")}>Kanban Stage Board</MenubarItem>
                  <MenubarSeparator />
                  <MenubarItem render={<Link to="/calendar" />}>
                    <RiCalendarLine className="size-4" />
                    Compliance Calendar
                  </MenubarItem>
                </MenubarContent>
              </MenubarMenu>
            </Menubar>

            <ToggleGroup
              variant="outline"
              size="sm"
              value={[view]}
              onValueChange={(vals) => {
                const next = vals[vals.length - 1]
                if (next === "table" || next === "board") setView(next)
              }}
            >
              <ToggleGroupItem value="table" aria-label="List view" className="gap-1">
                <RiTableLine className="size-3.5" />
                List
              </ToggleGroupItem>
              <ToggleGroupItem value="board" aria-label="Board view" className="gap-1">
                <RiLayoutGridLine className="size-3.5" />
                Board
              </ToggleGroupItem>
            </ToggleGroup>

            {user?.role !== "client" && (
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <RiAddLine className="size-4" />
                Create task
              </Button>
            )}
          </div>
        }
      />

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="open">Open ({counts.open})</TabsTrigger>
          <TabsTrigger value="pending_from_client">Waiting for Client ({counts.pending_from_client})</TabsTrigger>
          <TabsTrigger value="under_review">Under Review ({counts.under_review})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({counts.completed})</TabsTrigger>
          <TabsTrigger value="all">All tasks ({counts.all})</TabsTrigger>
        </TabsList>
      </Tabs>

      {!tasks ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : view === "table" ? (
        <DataTable
          columns={columns}
          data={filtered}
          searchPlaceholder="Search assignments by code, title, client, TL…"
          toolbarExtra={
            <div className="flex items-center gap-2">
              {filterClientId && (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    searchParams.delete("filterClient")
                    setSearchParams(searchParams, { replace: true })
                  }}
                >
                  Clear client filter ✕
                </Button>
              )}
              {(overdueOnly || recurringOnly) && (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => {
                    setOverdueOnly(false)
                    setRecurringOnly(false)
                  }}
                >
                  Clear quick filters ✕
                </Button>
              )}
              <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v || "all")}>
                <SelectTrigger size="sm" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c === "all" ? "All services" : c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
          emptyMessage={tab === "completed" ? "No completed tasks yet." : "No assignments match this filter."}
          rowClassName={(t) => (isOverdue(t.due_date, t.status) ? "bg-destructive/5" : "")}
          onRowClick={(t) => setDrawerTaskId(t.id)}
          renderRowContextMenu={(t) => (
            <ContextMenuContent className="w-56">
              <ContextMenuGroup>
                <ContextMenuLabel>{formatTaskCode(t.id)} Actions</ContextMenuLabel>
              </ContextMenuGroup>
              <ContextMenuSeparator />
              <ContextMenuGroup>
                <ContextMenuItem onClick={() => setDrawerTaskId(t.id)}>
                  <RiLayoutRightLine className="size-4" />
                  Inspect in Drawer
                  <ContextMenuShortcut>Click</ContextMenuShortcut>
                </ContextMenuItem>
                <ContextMenuItem onClick={() => navigate(`/tasks/${t.id}`)}>
                  <RiExternalLinkLine className="size-4" />
                  Open Full Workspace
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => {
                    navigator.clipboard?.writeText(formatTaskCode(t.id))
                    toast.success(`Copied ${formatTaskCode(t.id)}`)
                  }}
                >
                  <RiFileCopyLine className="size-4" />
                  Copy Task Code
                </ContextMenuItem>
              </ContextMenuGroup>
            </ContextMenuContent>
          )}
        />
      ) : (
        <TaskKanbanBoard tasks={filtered} onOpenTask={(id) => setDrawerTaskId(id)} />
      )}

      <TaskDetailDrawer
        taskId={drawerTaskId}
        onClose={() => setDrawerTaskId(null)}
        onSelectTask={(nextId) => setDrawerTaskId(nextId)}
        onChanged={load}
      />

      {createOpen && (
        <CreateTaskDialog
          open={createOpen}
          onOpenChange={closeCreate}
          initialClientId={initialClientId}
          initialTemplateId={initialTemplateId}
          onCreated={(id) => {
            closeCreate(false)
            load()
            navigate(`/tasks/${id}`)
          }}
        />
      )}
    </div>
  )
}
