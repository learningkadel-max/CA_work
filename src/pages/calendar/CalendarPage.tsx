import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  RiAddLine,
  RiArrowDownSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCalendarCheckLine,
  RiCalendarEventLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatTaskCode, isOverdue } from "@/lib/format"
import type { Task, TaskStatus } from "@/lib/types"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { TaskDetailDrawer } from "@/pages/tasks/components/TaskDetailDrawer"

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const PILL_STYLES: Record<TaskStatus, string> = {
  not_started:
    "border-zinc-200 bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
  in_progress:
    "border-primary/25 bg-secondary text-secondary-foreground hover:bg-secondary/80",
  pending_from_client:
    "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
  under_review:
    "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200",
  completed:
    "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
}

function toDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

export default function CalendarPage() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [drawerTaskId, setDrawerTaskId] = useState<number | null>(null)

  const load = useCallback(() => {
    api.get<Task[]>("/api/tasks").then(setTasks).catch(() => setTasks([]))
  }, [])

  useEffect(load, [load])

  const categories = useMemo(() => {
    if (!tasks) return ["all"]
    const cats = new Set(tasks.map((t) => t.category || "General"))
    return ["all", ...Array.from(cats)]
  }, [tasks])

  const filteredTasks = useMemo(() => {
    if (!tasks) return []
    if (categoryFilter === "all") return tasks
    return tasks.filter((t) => (t.category || "General") === categoryFilter)
  }, [tasks, categoryFilter])

  const byDate = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const t of filteredTasks) {
      if (!t.due_date) continue
      const key = t.due_date.slice(0, 10)
      const list = map.get(key) || []
      list.push(t)
      map.set(key, list)
    }
    return map
  }, [filteredTasks])

  const unscheduled = useMemo(
    () => filteredTasks.filter((t) => !t.due_date && t.status !== "completed"),
    [filteredTasks]
  )

  const { year, month } = cursor
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const monthLabel = new Date(year, month, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
  const todayKey = new Date().toISOString().slice(0, 10)

  const prevMonth = () =>
    setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }))
  const nextMonth = () =>
    setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }))
  const goToday = () => {
    const now = new Date()
    setCursor({ year: now.getFullYear(), month: now.getMonth() })
  }

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOfWeek }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div>
      <PageHeader
        title="Plan ahead. Stay on track."
        subtitle="Internal working target dates across GST, Income Tax, TDS, Audit, and Accounting engagements."
        actions={
          <>
            <Button variant="outline" size="sm" render={<Link to="/tasks" />}>
              View assignments
            </Button>
            {user?.role !== "client" && (
              <Button size="sm" render={<Link to="/tasks?create=1" />}>
                <RiAddLine className="size-4" />
                Create task
              </Button>
            )}
          </>
        }
      />

      {!tasks ? (
        <Skeleton className="h-[520px] w-full rounded-xl" />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <ButtonGroup>
                  <Tooltip>
                    <TooltipTrigger render={<Button variant="outline" size="icon-sm" onClick={prevMonth} aria-label="Previous month" />}>
                      <RiArrowLeftSLine className="size-4" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Previous month</TooltipContent>
                  </Tooltip>
                  <Button variant="outline" size="sm" onClick={goToday} className="gap-1.5 text-xs font-medium">
                    <RiCalendarCheckLine className="size-3.5 text-primary" />
                    Today
                  </Button>
                  <Tooltip>
                    <TooltipTrigger render={<Button variant="outline" size="icon-sm" onClick={nextMonth} aria-label="Next month" />}>
                      <RiArrowRightSLine className="size-4" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Next month</TooltipContent>
                  </Tooltip>
                </ButtonGroup>

                <Popover>
                  <PopoverTrigger
                    render={
                      <Button variant="outline" size="sm" className="gap-1.5 font-heading text-sm font-semibold">
                        <RiCalendarEventLine className="size-4 text-primary" />
                        {monthLabel}
                      </Button>
                    }
                  />
                  <PopoverContent align="start" className="w-auto p-2">
                    <Calendar
                      mode="single"
                      selected={new Date(year, month, 1)}
                      onSelect={(date) => {
                        if (date) setCursor({ year: date.getFullYear(), month: date.getMonth() })
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v || "all")}>
                <SelectTrigger size="sm" className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c === "all" ? "All Services" : c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="p-0">
              <div className="grid grid-cols-7 border-b bg-muted/40">
                {WEEKDAYS.map((d) => (
                  <div
                    key={d}
                    className="px-2 py-2 text-center text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y">
                {cells.map((day, idx) => {
                  if (!day) {
                    return <div key={`empty-${idx}`} className="min-h-24 bg-muted/15 p-1.5 sm:min-h-28" />
                  }
                  const dateKey = toDateKey(year, month, day)
                  const dayTasks = byDate.get(dateKey) || []
                  const isToday = dateKey === todayKey
                  return (
                    <div key={dateKey} className={`min-h-24 p-1.5 sm:min-h-28 sm:p-2 ${isToday ? "bg-secondary/35" : ""}`}>
                      <div className="mb-1 flex items-center justify-between">
                        <span
                          className={`inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${
                            isToday ? "bg-primary font-bold text-primary-foreground" : "font-medium text-muted-foreground"
                          }`}
                        >
                          {day}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
                            {dayTasks.length}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        {dayTasks.slice(0, 3).map((t) => {
                          const overdue = isOverdue(t.due_date, t.status)
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setDrawerTaskId(t.id)}
                              title={`${formatTaskCode(t.id)} · ${t.title} (${t.client_name})`}
                              className={`block w-full truncate rounded-md border px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors ${
                                overdue
                                  ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15"
                                  : PILL_STYLES[t.status]
                              }`}
                            >
                              <span className="font-mono text-[10px] opacity-75">{formatTaskCode(t.id)}</span>{" "}
                              {t.title}
                            </button>
                          )
                        })}
                        {dayTasks.length > 3 && (
                          <Link to="/tasks" className="block px-1 text-[10px] font-medium text-primary hover:underline">
                            +{dayTasks.length - 3} more
                          </Link>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {unscheduled.length > 0 && (
            <Collapsible defaultOpen className="group/unsched">
              <Card>
                <CardHeader className="py-3.5">
                  <CollapsibleTrigger className="flex w-full items-center justify-between text-left">
                    <CardTitle className="text-sm">Open Tasks Without a Due Date ({unscheduled.length})</CardTitle>
                    <RiArrowDownSLine className="size-4 text-muted-foreground transition-transform duration-200 group-data-closed/unsched:-rotate-90" />
                  </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent className="flex flex-wrap gap-2 pt-0">
                    {unscheduled.map((t) => (
                      <Badge
                        key={t.id}
                        variant="outline"
                        render={<button type="button" onClick={() => setDrawerTaskId(t.id)} />}
                      >
                        <span className="font-mono text-[10px] text-muted-foreground">{formatTaskCode(t.id)}</span>
                        {t.title}
                      </Badge>
                    ))}
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          )}
        </div>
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
