import { Link } from "react-router-dom"
import {
  RiArrowRightLine,
  RiCheckboxCircleLine,
  RiCustomerService2Line,
  RiFolderUploadLine,
  RiMailLine,
  RiPhoneLine,
  RiTaskLine,
  RiTimeLine,
  RiUploadCloud2Line,
} from "@remixicon/react"
import { formatDate, formatDateTime, getInitials } from "@/lib/format"
import { StatCard } from "@/components/common/StatCard"
import { TaskStatusBadge } from "@/components/common/StatusBadge"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ServicesDonutCard } from "./ServicesDonutCard"
import { statusCount, type ClientDashboardData } from "../types"

export function ClientDashboard({
  data,
  onOpenTask,
}: {
  data: ClientDashboardData
  onOpenTask: (id: number) => void
}) {
  const openCount =
    statusCount(data.tasksByStatus, "not_started") +
    statusCount(data.tasksByStatus, "in_progress") +
    statusCount(data.tasksByStatus, "pending_from_client") +
    statusCount(data.tasksByStatus, "under_review")

  const completedCount = statusCount(data.tasksByStatus, "completed")

  return (
    <div className="space-y-6">
      {data.pendingRequests.length > 0 && (
        <Alert className="border-amber-300/70 bg-amber-50/70 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-100">
          <RiFolderUploadLine className="size-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle>
            Action Needed: {data.pendingRequests.length} Pending Document Request
            {data.pendingRequests.length === 1 ? "" : "s"}
          </AlertTitle>
          <AlertDescription className="text-amber-900/90 dark:text-amber-200/90">
            Our CA team is waiting for your supporting records to proceed with filing & review.
          </AlertDescription>
          <AlertAction>
            <Button size="xs" render={<Link to="/requests" />}>
              <RiUploadCloud2Line className="size-3.5" />
              Upload Documents
            </Button>
          </AlertAction>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Engagements"
          value={openCount}
          hint="Currently processed by our CA team"
          icon={<RiTaskLine className="size-4" />}
          tone="default"
        />
        <StatCard
          label="Documents Needed"
          value={data.pendingRequests.length}
          hint="Awaiting your upload"
          icon={<RiFolderUploadLine className="size-4" />}
          tone={data.pendingRequests.length > 0 ? "warning" : "success"}
        />
        <StatCard
          label="Completed Filings"
          value={completedCount}
          hint="Signed deliverables ready to download"
          icon={<RiCheckboxCircleLine className="size-4" />}
          tone="success"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <span>Action Centre — Documents to Provide</span>
                {data.pendingRequests.length > 0 && (
                  <Badge variant="secondary" className="tabular-nums">
                    {data.pendingRequests.length}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>Items requested by your engagement team</CardDescription>
            </div>
            <Button size="xs" variant="outline" render={<Link to="/requests" />}>
              All Requests
              <RiArrowRightLine className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {data.pendingRequests.length === 0 ? (
              <Empty className="border bg-muted/20 py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <RiCheckboxCircleLine className="size-5 text-emerald-600 dark:text-emerald-400" />
                  </EmptyMedia>
                  <EmptyTitle>All documents received</EmptyTitle>
                  <EmptyDescription>
                    Thank you! There are no pending document uploads required from your side right now.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-2">
                {data.pendingRequests.map((r) => (
                  <Item
                    key={r.id}
                    variant="outline"
                    size="sm"
                    className="cursor-pointer border-amber-200/80 bg-amber-50/40 hover:border-amber-300 dark:border-amber-900/60 dark:bg-amber-950/20"
                    onClick={() => onOpenTask(r.task_id)}
                  >
                    <ItemMedia variant="icon" className="bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      <RiTimeLine className="size-4" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="text-xs font-semibold text-foreground">{r.item_name}</ItemTitle>
                      <ItemDescription className="text-[11px]">
                        {r.task_title} · Requested {formatDateTime(r.created_at)}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions onClick={(e) => e.stopPropagation()}>
                      <Button size="xs" render={<Link to="/requests" />}>
                        <RiUploadCloud2Line className="size-3.5" />
                        Upload
                      </Button>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <ServicesDonutCard categories={data.tasksByCategory || []} />

          {data.manager && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <RiCustomerService2Line className="size-4 text-primary" />
                  Your Engagement Lead
                </CardTitle>
                <CardDescription>Dedicated point of contact at our CA practice</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Item variant="muted" size="sm">
                  <ItemMedia>
                    <Avatar>
                      <AvatarFallback className="bg-primary/15 font-semibold text-primary">
                        {getInitials(data.manager.name)}
                      </AvatarFallback>
                    </Avatar>
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="text-sm font-semibold">{data.manager.name}</ItemTitle>
                    <ItemDescription className="text-xs">{data.manager.email}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button size="icon-xs" variant="outline" render={<a href={`mailto:${data.manager.email}`} />} aria-label="Email manager">
                      <RiMailLine className="size-3.5" />
                    </Button>
                    {data.manager.phone && (
                      <Button size="icon-xs" variant="outline" render={<a href={`tel:${data.manager.phone}`} />} aria-label="Call manager">
                        <RiPhoneLine className="size-3.5" />
                      </Button>
                    )}
                  </ItemActions>
                </Item>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">Real-Time Work Status & Deliverables</CardTitle>
            <CardDescription>Click any engagement to view live stage updates or download filed returns</CardDescription>
          </div>
          <Button size="xs" variant="outline" render={<Link to="/documents" />}>
            Deliverables Vault
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          {data.recentTasks.length === 0 ? (
            <Empty className="border bg-muted/20 py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <RiTaskLine className="size-5 text-muted-foreground" />
                </EmptyMedia>
                <EmptyTitle>No assignments yet</EmptyTitle>
                <EmptyDescription>
                  Engagements created for your organization will appear here in real time.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ItemGroup className="gap-2">
              {data.recentTasks.map((t) => (
                <Item
                  key={t.id}
                  variant="outline"
                  size="sm"
                  className="cursor-pointer transition-colors hover:border-primary/40 hover:bg-muted/35"
                  onClick={() => onOpenTask(t.id)}
                >
                  <ItemContent>
                    <ItemTitle className="text-xs font-semibold text-foreground">{t.title}</ItemTitle>
                    <ItemDescription className="text-[11px]">
                      {t.category ? `${t.category} · ` : ""}Due {formatDate(t.due_date)}
                      {t.completed_at ? ` · Completed ${formatDateTime(t.completed_at)}` : ""}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <TaskStatusBadge status={t.status} />
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
