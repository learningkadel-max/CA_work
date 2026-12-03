import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  RiArrowRightLine,
  RiBuilding2Line,
  RiCalendarLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiInboxLine,
  RiLayoutRightLine,
  RiUserLine,
} from "@remixicon/react"
import { formatDate, formatTaskCode, getInitials, isOverdue, STATUS_LABELS } from "@/lib/format"
import type { Task, TaskStatus } from "@/lib/types"
import { FrequencyBadge, PriorityBadge, TaskStatusBadge } from "@/components/common/StatusBadge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

export function WorkOverviewCard({
  tasks,
  onOpenTask,
}: {
  tasks: Task[]
  onOpenTask: (id: number) => void
}) {
  const navigate = useNavigate()
  const [tab, setTab] = useState<string>("all")
  const [priorityFilter, setPriorityFilter] = useState<string>("all")

  const counts = useMemo(() => {
    return {
      all: tasks.length,
      in_progress: tasks.filter((t) => t.status === "in_progress" || t.status === "not_started").length,
      pending_from_client: tasks.filter((t) => t.status === "pending_from_client").length,
      under_review: tasks.filter((t) => t.status === "under_review").length,
      completed: tasks.filter((t) => t.status === "completed").length,
    }
  }, [tasks])

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => {
        if (tab === "in_progress") return t.status === "in_progress" || t.status === "not_started"
        if (tab !== "all") return t.status === (tab as TaskStatus)
        return true
      })
      .filter((t) => (priorityFilter === "all" ? true : t.priority === priorityFilter))
      .slice(0, 8)
  }, [tasks, tab, priorityFilter])

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">Work Overview</CardTitle>
          <CardDescription>
            Live engagement queue · right-click any row for quick actions
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[priorityFilter]}
            onValueChange={(vals) => {
              const next = vals[vals.length - 1] || "all"
              setPriorityFilter(next)
            }}
          >
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="high">High</ToggleGroupItem>
            <ToggleGroupItem value="medium">Medium</ToggleGroupItem>
          </ToggleGroup>
          <Button size="sm" variant="outline" render={<Link to="/tasks" />}>
            View All Tasks
            <RiArrowRightLine className="size-3.5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex h-auto flex-wrap justify-start gap-1">
            <TabsTrigger value="all" className="gap-1.5 text-xs">
              All <Badge variant="secondary" className="h-4 px-1 text-[10px]">{counts.all}</Badge>
            </TabsTrigger>
            <TabsTrigger value="in_progress" className="gap-1.5 text-xs">
              Active <Badge variant="secondary" className="h-4 px-1 text-[10px]">{counts.in_progress}</Badge>
            </TabsTrigger>
            <TabsTrigger value="pending_from_client" className="gap-1.5 text-xs">
              Client Wait <Badge variant="secondary" className="h-4 px-1 text-[10px]">{counts.pending_from_client}</Badge>
            </TabsTrigger>
            <TabsTrigger value="under_review" className="gap-1.5 text-xs">
              Review <Badge variant="secondary" className="h-4 px-1 text-[10px]">{counts.under_review}</Badge>
            </TabsTrigger>
            <TabsTrigger value="completed" className="gap-1.5 text-xs">
              Done <Badge variant="secondary" className="h-4 px-1 text-[10px]">{counts.completed}</Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {filtered.length === 0 ? (
          <Empty className="border bg-muted/20 py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RiInboxLine className="size-5 text-muted-foreground" />
              </EmptyMedia>
              <EmptyTitle>No assignments in this view</EmptyTitle>
              <EmptyDescription>
                Adjust the status tab or priority filter to inspect other active engagements.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="overflow-hidden rounded-xl border">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Assignment</TableHead>
                  <TableHead className="hidden md:table-cell">Client</TableHead>
                  <TableHead className="hidden lg:table-cell">Owner</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">Due Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((t) => {
                  const overdue = isOverdue(t.due_date, t.status)
                  const subCount = t.subtask_count ?? 0
                  const subDone = t.subtasks_completed ?? 0
                  const subPct = subCount > 0 ? Math.round((subDone / subCount) * 100) : 0

                  return (
                    <ContextMenu key={t.id}>
                      <ContextMenuTrigger
                        render={
                          <TableRow
                            onClick={() => onOpenTask(t.id)}
                            className="cursor-pointer transition-colors hover:bg-muted/45"
                          />
                        }
                      >
                        <TableCell className="py-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                                {formatTaskCode(t.id)}
                              </span>
                              <span className="font-medium text-foreground">{t.title}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <FrequencyBadge frequency={t.frequency} />
                              <PriorityBadge priority={t.priority} />
                              {subCount > 0 && (
                                <span className="text-[11px] text-muted-foreground tabular-nums">
                                  · {subDone}/{subCount} sub-tasks
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="hidden py-3 md:table-cell" onClick={(e) => e.stopPropagation()}>
                          <HoverCard>
                            <HoverCardTrigger
                              render={
                                <button
                                  type="button"
                                  onClick={() => onOpenTask(t.id)}
                                  className="inline-flex items-center gap-1.5 text-left text-xs font-medium text-foreground hover:text-primary"
                                />
                              }
                            >
                              <RiBuilding2Line className="size-3.5 text-muted-foreground" />
                              <span className="max-w-36 truncate">{t.client_name || "Client"}</span>
                            </HoverCardTrigger>
                            <HoverCardContent side="top" className="w-64 space-y-2">
                              <div className="space-y-0.5">
                                <p className="text-xs font-semibold text-foreground">{t.client_name}</p>
                                {t.business_name && (
                                  <p className="text-[11px] text-muted-foreground">{t.business_name}</p>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1.5 text-[11px]">
                                <Badge variant="secondary">{t.category || "General"}</Badge>
                                <Badge variant="outline">{STATUS_LABELS[t.status]}</Badge>
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <RiCalendarLine className="size-3.5" />
                                <span>Due {formatDate(t.due_date)}</span>
                              </div>
                            </HoverCardContent>
                          </HoverCard>
                        </TableCell>

                        <TableCell className="hidden py-3 lg:table-cell" onClick={(e) => e.stopPropagation()}>
                          {t.owner_name ? (
                            <HoverCard>
                              <HoverCardTrigger
                                render={
                                  <button
                                    type="button"
                                    onClick={() => onOpenTask(t.id)}
                                    className="inline-flex items-center gap-2 text-xs font-medium hover:text-primary"
                                  />
                                }
                              >
                                <Avatar size="sm" className="size-6">
                                  <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                                    {getInitials(t.owner_name)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="truncate">{t.owner_name}</span>
                              </HoverCardTrigger>
                              <HoverCardContent side="top" className="w-60 space-y-2">
                                <div className="flex items-center gap-2.5">
                                  <Avatar size="sm">
                                    <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                                      {getInitials(t.owner_name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="text-xs font-semibold">{t.owner_name}</p>
                                    <p className="text-[11px] text-muted-foreground">Task Owner / TL</p>
                                  </div>
                                </div>
                                {subCount > 0 && (
                                  <div className="space-y-1">
                                    <div className="flex justify-between text-[11px] text-muted-foreground">
                                      <span>Sub-task proof completion</span>
                                      <span className="font-medium text-foreground tabular-nums">{subPct}%</span>
                                    </div>
                                    <Progress value={subPct} className="w-full" />
                                  </div>
                                )}
                              </HoverCardContent>
                            </HoverCard>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <RiUserLine className="size-3.5" /> Unassigned
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="py-3">
                          <TaskStatusBadge status={t.status} />
                        </TableCell>

                        <TableCell className="hidden py-3 sm:table-cell">
                          <span
                            className={cn(
                              "font-mono text-xs tabular-nums",
                              overdue ? "font-semibold text-destructive" : "text-muted-foreground"
                            )}
                          >
                            {formatDate(t.due_date)}
                            {overdue ? " · Overdue" : ""}
                          </span>
                        </TableCell>
                      </ContextMenuTrigger>

                      <ContextMenuContent className="w-56">
                        <ContextMenuGroup>
                          <ContextMenuLabel>{formatTaskCode(t.id)} Actions</ContextMenuLabel>
                        </ContextMenuGroup>
                        <ContextMenuSeparator />
                        <ContextMenuGroup>
                          <ContextMenuItem onClick={() => onOpenTask(t.id)}>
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
                    </ContextMenu>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
