import { RiTeamLine } from "@remixicon/react"
import { getInitials } from "@/lib/format"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"

interface WorkloadEntry {
  name: string
  designation?: string | null
  open_tasks: number
  completed_tasks: number
}

export function TeamWorkloadCard({ workload }: { workload: WorkloadEntry[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Team Workload</CardTitle>
        <CardDescription>Bandwidth distribution across Team Leads & Juniors</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {workload.length === 0 ? (
          <Empty className="border bg-muted/20 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RiTeamLine className="size-5 text-muted-foreground" />
              </EmptyMedia>
              <EmptyTitle>No active staff yet</EmptyTitle>
              <EmptyDescription>Add Team Leads and Junior Associates to monitor assignment load.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="gap-2.5">
            {workload.map((w) => {
              const total = w.open_tasks + w.completed_tasks
              const completionPct = total > 0 ? Math.round((w.completed_tasks / total) * 100) : 0
              const loadLabel = w.open_tasks >= 4 ? "High Load" : w.open_tasks >= 2 ? "Balanced" : "Available"
              const loadClass =
                w.open_tasks >= 4
                  ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"

              return (
                <HoverCard key={w.name}>
                  <HoverCardTrigger
                    render={
                      <Item variant="outline" size="sm" className="cursor-default hover:bg-muted/35" />
                    }
                  >
                    <ItemMedia>
                      <Avatar size="sm">
                        <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                          {getInitials(w.name)}
                        </AvatarFallback>
                      </Avatar>
                    </ItemMedia>
                    <ItemContent className="gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <ItemTitle className="text-xs font-semibold">
                          <span>{w.name}</span>
                          {w.designation && (
                            <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                              {w.designation}
                            </Badge>
                          )}
                        </ItemTitle>
                        <Badge variant="outline" className={`h-4 px-1.5 text-[10px] ${loadClass}`}>
                          {loadLabel}
                        </Badge>
                      </div>
                      <Progress value={completionPct} className="w-full" />
                      <ItemDescription className="flex justify-between text-[11px] tabular-nums">
                        <span>{w.open_tasks} open</span>
                        <span>{w.completed_tasks} closed ({completionPct}%)</span>
                      </ItemDescription>
                    </ItemContent>
                  </HoverCardTrigger>
                  <HoverCardContent side="left" className="w-60 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar size="sm">
                        <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                          {getInitials(w.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-xs font-semibold">{w.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {w.designation === "TL" ? "Team Lead (Reviewer)" : "Junior Associate"}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2 text-center text-xs">
                      <div>
                        <p className="font-heading text-base font-bold tabular-nums">{w.open_tasks}</p>
                        <p className="text-[10px] text-muted-foreground">Open Owned</p>
                      </div>
                      <div>
                        <p className="font-heading text-base font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                          {w.completed_tasks}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Completed</p>
                      </div>
                    </div>
                  </HoverCardContent>
                </HoverCard>
              )
            })}
          </ItemGroup>
        )}
      </CardContent>
    </Card>
  )
}
