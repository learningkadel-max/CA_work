import { RiAlarmWarningLine, RiCalendarCheckLine, RiCalendarLine } from "@remixicon/react"
import { formatDate } from "@/lib/format"
import { PriorityBadge } from "@/components/common/StatusBadge"
import { Badge } from "@/components/ui/badge"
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { DueSoonItem } from "../types"

function daysUntil(dateStr?: string | null) {
  if (!dateStr) return null
  const today = new Date().toISOString().slice(0, 10)
  const diff = Math.round(
    (new Date(dateStr + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / 86400000
  )
  return diff
}

export function UpcomingDeadlinesCard({
  items,
  onOpenTask,
}: {
  items: DueSoonItem[]
  onOpenTask: (id: number) => void
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <span>Upcoming Deadlines</span>
          {items.length > 0 && (
            <Badge variant="secondary" className="tabular-nums">
              {items.length}
            </Badge>
          )}
        </CardTitle>
        <CardDescription>Statutory filings due within the active cycle</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pt-0">
        {items.length === 0 ? (
          <Empty className="border bg-muted/20 py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RiCalendarCheckLine className="size-5 text-emerald-600 dark:text-emerald-400" />
              </EmptyMedia>
              <EmptyTitle>No urgent deadlines</EmptyTitle>
              <EmptyDescription>
                All compliance assignments are currently ahead of statutory due dates.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="gap-2">
            {items.map((item) => {
              const days = daysUntil(item.due_date)
              const overdue = days !== null && days < 0
              const dueLabel =
                days === null
                  ? "No date"
                  : days < 0
                    ? `${Math.abs(days)}d overdue`
                    : days === 0
                      ? "Due today"
                      : `${days}d left`

              return (
                <Item
                  key={item.id}
                  variant="outline"
                  size="sm"
                  className={cn(
                    "cursor-pointer transition-colors hover:border-primary/40 hover:bg-muted/35",
                    overdue && "border-destructive/35 bg-destructive/5"
                  )}
                  onClick={() => onOpenTask(item.id)}
                >
                  <ItemMedia
                    variant="icon"
                    className={cn(
                      overdue ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary"
                    )}
                  >
                    {overdue ? <RiAlarmWarningLine className="size-4" /> : <RiCalendarLine className="size-4" />}
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="text-xs font-semibold text-foreground">{item.title}</ItemTitle>
                    <ItemDescription className="text-[11px]">
                      {item.client_name} · {formatDate(item.due_date)}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions className="shrink-0 flex-col items-end gap-1">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Badge
                            variant={overdue ? "destructive" : "secondary"}
                            className="h-5 px-1.5 text-[10px] tabular-nums"
                          >
                            {dueLabel}
                          </Badge>
                        }
                      />
                      <TooltipContent side="left">Click to open task workspace</TooltipContent>
                    </Tooltip>
                    {item.priority && <PriorityBadge priority={item.priority} />}
                  </ItemActions>
                </Item>
              )
            })}
          </ItemGroup>
        )}
      </CardContent>
    </Card>
  )
}
