import { useState } from "react"
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts"
import { STATUS_LABELS } from "@/lib/format"
import type { TaskStatus } from "@/lib/types"
import { RiBarChartBoxLine, RiPieChart2Line } from "@remixicon/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { CategoryCount, StatusCount } from "../types"

const PIPELINE_COLORS: Record<TaskStatus, string> = {
  not_started: "#94a3b8",
  in_progress: "var(--chart-1)",
  pending_from_client: "var(--chart-3)",
  under_review: "var(--chart-4)",
  completed: "var(--chart-2)",
}

const DONUT_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

const pipelineConfig = {
  count: { label: "Assignments" },
} satisfies ChartConfig

const workloadConfig = {
  open_tasks: { label: "Open", color: "var(--chart-1)" },
  completed_tasks: { label: "Completed", color: "var(--chart-2)" },
} satisfies ChartConfig

const donutConfig = {
  count: { label: "Assignments" },
} satisfies ChartConfig

export function AnalyticsHubCard({
  tasksByStatus,
  tasksByCategory,
  workload,
}: {
  tasksByStatus: StatusCount[]
  tasksByCategory: CategoryCount[]
  workload: { name: string; designation?: string | null; open_tasks: number; completed_tasks: number }[]
}) {
  const [view, setView] = useState("pipeline")

  const pipelineData = (Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => ({
    status: s,
    label: STATUS_LABELS[s],
    count: tasksByStatus.find((r) => r.status === s)?.count ?? 0,
    fill: PIPELINE_COLORS[s],
  }))

  const categoryData = tasksByCategory.map((c, idx) => ({
    ...c,
    fill: DONUT_COLORS[idx % DONUT_COLORS.length],
  }))
  const totalCategoryTasks = categoryData.reduce((sum, c) => sum + c.count, 0)

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
        <div>
          <CardTitle className="text-base">Practice Analytics</CardTitle>
          <CardDescription>Live pipeline, service mix, and team output</CardDescription>
        </div>
        <Tabs value={view} onValueChange={setView}>
          <TabsList>
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="capacity">Capacity</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="flex-1 pt-2">
        {view === "pipeline" && (
          <ChartContainer config={pipelineConfig} className="h-64 w-full">
            <BarChart data={pipelineData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {pipelineData.map((entry) => (
                  <Cell key={entry.status} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        )}

        {view === "services" && (
          <>
            {categoryData.length === 0 ? (
              <Empty className="h-64 border bg-muted/20">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <RiPieChart2Line className="size-5 text-muted-foreground" />
                  </EmptyMedia>
                  <EmptyTitle>No assignments created</EmptyTitle>
                  <EmptyDescription>Service line distribution appears once tasks exist.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center gap-6 sm:flex-row">
                <div className="relative size-48 shrink-0">
                  <ChartContainer config={donutConfig} className="size-48">
                    <PieChart>
                      <ChartTooltip content={<ChartTooltipContent nameKey="category" />} />
                      <Pie data={categoryData} dataKey="count" nameKey="category" innerRadius={56} outerRadius={84} paddingAngle={3}>
                        {categoryData.map((entry) => (
                          <Cell key={entry.category} fill={entry.fill} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-heading text-2xl leading-none font-bold tabular-nums">{totalCategoryTasks}</span>
                    <span className="mt-1 text-[11px] text-muted-foreground">Total Tasks</span>
                  </div>
                </div>

                <div className="w-full max-w-xs space-y-2.5">
                  {categoryData.map((c) => (
                    <div key={c.category} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full" style={{ backgroundColor: c.fill }} />
                        <span className="font-medium text-foreground">{c.category}</span>
                      </div>
                      <span className="font-mono font-semibold text-muted-foreground tabular-nums">{c.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {view === "capacity" && (
          <>
            {workload.length === 0 ? (
              <Empty className="h-64 border bg-muted/20">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <RiBarChartBoxLine className="size-5 text-muted-foreground" />
                  </EmptyMedia>
                  <EmptyTitle>No active staff yet</EmptyTitle>
                  <EmptyDescription>Add Team Leads and Associates to monitor output capacity.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ChartContainer config={workloadConfig} className="h-64 w-full">
                <BarChart data={workload} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="open_tasks" stackId="a" fill="var(--color-open_tasks)" radius={[0, 0, 6, 6]} />
                  <Bar dataKey="completed_tasks" stackId="a" fill="var(--color-completed_tasks)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartContainer>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
