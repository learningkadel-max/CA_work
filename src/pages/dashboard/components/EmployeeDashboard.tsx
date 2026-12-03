import { Link } from "react-router-dom"
import {
  RiArrowRightLine,
  RiCheckboxCircleLine,
  RiEyeLine,
  RiFolderLockLine,
  RiLock2Line,
  RiTaskLine,
  RiUserReceived2Line,
} from "@remixicon/react"
import { formatDate } from "@/lib/format"
import type { Task } from "@/lib/types"
import { StatCard } from "@/components/common/StatCard"
import { SubtaskStatusBadge } from "@/components/common/StatusBadge"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { UpcomingDeadlinesCard } from "./UpcomingDeadlinesCard"
import { WorkOverviewCard } from "./WorkOverviewCard"
import type { EmployeeDashboardData } from "../types"

export function EmployeeDashboard({
  data,
  tasks,
  onOpenTask,
}: {
  data: EmployeeDashboardData
  tasks: Task[]
  onOpenTask: (id: number) => void
}) {
  return (
    <div className="space-y-6">
      {data.underReview > 0 && (
        <Alert className="border-primary/30 bg-secondary/45">
          <RiEyeLine className="size-4 text-primary" />
          <AlertTitle>
            {data.underReview} Engagement{data.underReview === 1 ? "" : "s"} Ready for TL Review
          </AlertTitle>
          <AlertDescription>
            All delegated sub-tasks are completed with proof. Verify working papers and attach final signed deliverables to close.
          </AlertDescription>
          <AlertAction>
            <Button size="xs" variant="outline" render={<Link to="/tasks?status=under_review" />}>
              Review Now
              <RiArrowRightLine className="size-3.5" />
            </Button>
          </AlertAction>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Owned Assignments"
          value={data.ownedOpen}
          hint="Tasks where you are TL / owner"
          icon={<RiTaskLine className="size-4" />}
          tone="default"
        />
        <StatCard
          label="My Sub-tasks"
          value={data.mySubtasks}
          hint="Delegated steps awaiting completion proof"
          icon={<RiUserReceived2Line className="size-4" />}
          tone="info"
        />
        <StatCard
          label="Under TL Review"
          value={data.underReview}
          hint="Sub-tasks complete · ready for sign-off"
          icon={<RiEyeLine className="size-4" />}
          tone="purple"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <span>My Delegated Sub-tasks</span>
                {data.mySubtaskList.length > 0 && (
                  <Badge variant="secondary" className="tabular-nums">
                    {data.mySubtaskList.length}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>Click any step to request client docs or upload proof</CardDescription>
            </div>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Badge variant="outline" className="gap-1 text-[11px] font-normal">
                    <RiLock2Line className="size-3 text-primary" />
                    Proof Gate On
                  </Badge>
                }
              />
              <TooltipContent side="top">
                Sub-tasks cannot be checked off until completion proof is attached
              </TooltipContent>
            </Tooltip>
          </CardHeader>

          <CardContent className="pt-0">
            {data.mySubtaskList.length === 0 ? (
              <Empty className="border bg-muted/20 py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <RiCheckboxCircleLine className="size-5 text-emerald-600 dark:text-emerald-400" />
                  </EmptyMedia>
                  <EmptyTitle>All sub-tasks clear</EmptyTitle>
                  <EmptyDescription>
                    You have no pending delegated sub-tasks across client assignments.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-2">
                {data.mySubtaskList.map((st) => (
                  <Item
                    key={st.id}
                    variant="outline"
                    size="sm"
                    className="cursor-pointer transition-colors hover:border-primary/40 hover:bg-muted/35"
                    onClick={() => onOpenTask(st.task_id)}
                  >
                    <div className="flex items-center pt-0.5" onClick={(e) => e.stopPropagation()}>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <span>
                              <Checkbox
                                checked={st.status === "completed"}
                                onCheckedChange={() => onOpenTask(st.task_id)}
                                aria-label={`Inspect ${st.title}`}
                              />
                            </span>
                          }
                        />
                        <TooltipContent side="right">
                          {st.status === "completed"
                            ? "Completed with proof attached"
                            : "Open task drawer to upload mandatory proof & complete"}
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <ItemContent>
                      <ItemTitle className="text-xs font-semibold text-foreground">{st.title}</ItemTitle>
                      <ItemDescription className="text-[11px]">
                        {st.task_title} · {st.client_name} · Due {formatDate(st.due_date)}
                      </ItemDescription>
                    </ItemContent>

                    <ItemActions>
                      <SubtaskStatusBadge status={st.status} />
                      <Button size="xs" variant="ghost">
                        <RiFolderLockLine className="size-3.5 text-primary" />
                      </Button>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-5">
          <UpcomingDeadlinesCard items={data.dueSoon || []} onOpenTask={onOpenTask} />
        </div>
      </div>

      <WorkOverviewCard tasks={tasks} onOpenTask={onOpenTask} />
    </div>
  )
}
