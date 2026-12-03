import { RiCalendarLine, RiRepeatLine, RiUserLine } from "@remixicon/react"
import { formatDate, formatTaskCode, FREQUENCY_LABELS, isOverdue } from "@/lib/format"
import type { Task, TaskStatus } from "@/lib/types"
import { PriorityBadge, TaskStatusBadge } from "@/components/common/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

const BOARD_GROUPS: { key: string; label: string; statuses: TaskStatus[] }[] = [
  { key: "todo", label: "To Do", statuses: ["not_started"] },
  { key: "progress", label: "In Progress", statuses: ["in_progress", "pending_from_client"] },
  { key: "review", label: "Review & Release", statuses: ["under_review"] },
  { key: "completed", label: "Completed", statuses: ["completed"] },
]

export function TaskKanbanBoard({ tasks, onOpenTask }: { tasks: Task[]; onOpenTask: (taskId: number) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {BOARD_GROUPS.map((col) => {
        const items = tasks.filter((t) => col.statuses.includes(t.status))
        return (
          <div key={col.key} className="flex flex-col rounded-xl border bg-muted/40 p-3">
            <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
              <span className="text-xs font-semibold tracking-wider text-foreground uppercase">{col.label}</span>
              <Badge variant="secondary" className="tabular-nums">
                {items.length}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {items.length === 0 ? (
                <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                  No assignments
                </div>
              ) : (
                items.map((t) => {
                  const total = t.subtask_count ?? 0
                  const done = t.subtasks_completed ?? 0
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0
                  const overdue = isOverdue(t.due_date, t.status)
                  return (
                    <Card
                      key={t.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpenTask(t.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          onOpenTask(t.id)
                        }
                      }}
                      className="cursor-pointer gap-2.5 py-3 transition-all hover:border-primary/40 hover:shadow-md"
                    >
                      <CardContent className="space-y-2.5 px-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                            {formatTaskCode(t.id)}
                          </span>
                          <PriorityBadge priority={t.priority} />
                        </div>

                        <div>
                          <div className="line-clamp-2 text-sm leading-snug font-semibold text-foreground">{t.title}</div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">{t.client_name}</div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <TaskStatusBadge status={t.status} />
                          {t.frequency !== "one-time" && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary">
                              <RiRepeatLine className="size-3" />
                              {FREQUENCY_LABELS[t.frequency]}
                            </span>
                          )}
                        </div>

                        {total > 0 && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                              <span>Sub-tasks</span>
                              <span>
                                {done}/{total}
                              </span>
                            </div>
                            <Progress value={pct} className="h-1.5" />
                          </div>
                        )}

                        <div className="flex items-center justify-between border-t pt-2 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1 truncate">
                            <RiUserLine className="size-3" />
                            {t.owner_name || "Unassigned"}
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 tabular-nums ${
                              overdue ? "font-semibold text-destructive" : ""
                            }`}
                          >
                            <RiCalendarLine className="size-3" />
                            {formatDate(t.due_date)}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
