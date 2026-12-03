import { Link } from "react-router-dom"
import {
  RiAlarmWarningLine,
  RiArrowRightLine,
  RiBuilding2Line,
  RiCalendarCheckLine,
  RiHistoryLine,
  RiTaskLine,
  RiTeamLine,
} from "@remixicon/react"
import { formatDateTime } from "@/lib/format"
import type { Task } from "@/lib/types"
import { StatCard } from "@/components/common/StatCard"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { AnalyticsHubCard } from "./AnalyticsHubCard"
import { TeamWorkloadCard } from "./TeamWorkloadCard"
import { UpcomingDeadlinesCard } from "./UpcomingDeadlinesCard"
import { WorkOverviewCard } from "./WorkOverviewCard"
import { statusCount, type AdminDashboardData } from "../types"

export function AdminDashboard({
  data,
  tasks,
  onOpenTask,
}: {
  data: AdminDashboardData
  tasks: Task[]
  onOpenTask: (id: number) => void
}) {
  const openTasks =
    statusCount(data.tasksByStatus, "not_started") +
    statusCount(data.tasksByStatus, "in_progress") +
    statusCount(data.tasksByStatus, "pending_from_client") +
    statusCount(data.tasksByStatus, "under_review")

  const completedCount = statusCount(data.tasksByStatus, "completed")
  const pendingClientCount = statusCount(data.tasksByStatus, "pending_from_client")
  const reviewCount = statusCount(data.tasksByStatus, "under_review")

  return (
    <div className="space-y-6">
      {data.overdue > 0 && (
        <Alert variant="destructive" className="border-destructive/30 bg-destructive/5">
          <RiAlarmWarningLine className="size-4" />
          <AlertTitle>{data.overdue} Overdue Statutory Compliance Assignment{data.overdue === 1 ? "" : "s"}</AlertTitle>
          <AlertDescription>
            Review delayed filings, inspect missing client uploads, or reassign Team Lead ownership to avoid penalties.
          </AlertDescription>
          <AlertAction>
            <Button size="xs" variant="destructive" render={<Link to="/tasks" />}>
              Inspect Overdue Queue
              <RiArrowRightLine className="size-3.5" />
            </Button>
          </AlertAction>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Clients"
          value={data.clients}
          hint="Onboarded portals"
          icon={<RiBuilding2Line className="size-4" />}
          tone="info"
        />
        <StatCard
          label="Team Strength"
          value={data.employees}
          hint="TLs & Junior Associates"
          icon={<RiTeamLine className="size-4" />}
          tone="purple"
        />
        <StatCard
          label="Open Engagements"
          value={openTasks}
          hint={`${pendingClientCount} client wait · ${reviewCount} review · ${completedCount} done`}
          icon={<RiTaskLine className="size-4" />}
          tone="default"
        />
        <StatCard
          label={data.overdue > 0 ? "Overdue / Due Soon" : "Due This Week"}
          value={data.overdue > 0 ? data.overdue : data.dueThisWeek ?? 0}
          hint={data.overdue > 0 ? `${data.dueThisWeek ?? 0} due in next 7 days` : "All statutory SLAs on track"}
          icon={data.overdue > 0 ? <RiAlarmWarningLine className="size-4" /> : <RiCalendarCheckLine className="size-4" />}
          tone={data.overdue > 0 ? "danger" : "success"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AnalyticsHubCard
            tasksByStatus={data.tasksByStatus}
            tasksByCategory={data.tasksByCategory || []}
            workload={data.workload || []}
          />
        </div>
        <div className="lg:col-span-4">
          <UpcomingDeadlinesCard items={data.dueSoon || []} onOpenTask={onOpenTask} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <WorkOverviewCard tasks={tasks} onOpenTask={onOpenTask} />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <TeamWorkloadCard workload={data.workload || []} />

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base">Recent Practice Activity</CardTitle>
                <CardDescription>Immutable security & compliance log</CardDescription>
              </div>
              <Button size="xs" variant="ghost" render={<Link to="/audit-logs" />}>
                Full Audit
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              {data.recentActivity.length === 0 ? (
                <Empty className="border bg-muted/20 py-8">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <RiHistoryLine className="size-5 text-muted-foreground" />
                    </EmptyMedia>
                    <EmptyTitle>No activity logged</EmptyTitle>
                    <EmptyDescription>Actions across portals appear here automatically.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <ItemGroup className="gap-2">
                  {data.recentActivity.slice(0, 6).map((a) => (
                    <Item key={a.id} variant="muted" size="xs">
                      <ItemMedia variant="icon" className="bg-background text-primary">
                        <RiHistoryLine className="size-3.5" />
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle className="w-full justify-between text-xs">
                          <span className="truncate font-medium text-foreground">{a.user_name || "System"}</span>
                          <Badge variant="outline" className="h-4 px-1.5 font-mono text-[10px]">
                            {a.action}
                          </Badge>
                        </ItemTitle>
                        <ItemDescription className="text-[11px]">
                          {a.detail || `${a.entity}${a.entity_id ? ` #${a.entity_id}` : ""}`} ·{" "}
                          {formatDateTime(a.created_at)}
                        </ItemDescription>
                      </ItemContent>
                    </Item>
                  ))}
                </ItemGroup>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
