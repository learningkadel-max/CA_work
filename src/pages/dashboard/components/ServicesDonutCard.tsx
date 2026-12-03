import { RiPieChart2Line } from "@remixicon/react"
import { Cell, Pie, PieChart } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import type { CategoryCount } from "../types"

const DONUT_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

const donutConfig = {
  count: { label: "Assignments" },
} satisfies ChartConfig

export function ServicesDonutCard({ categories }: { categories: CategoryCount[] }) {
  const total = categories.reduce((sum, c) => sum + c.count, 0)
  const data = categories.map((c, idx) => ({
    ...c,
    fill: DONUT_COLORS[idx % DONUT_COLORS.length],
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Services at a glance</CardTitle>
        <CardDescription>Distribution across practice lines</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.length === 0 ? (
          <Empty className="border bg-muted/20 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RiPieChart2Line className="size-5 text-muted-foreground" />
              </EmptyMedia>
              <EmptyTitle>No services tracked yet</EmptyTitle>
              <EmptyDescription>Your compliance category breakdown will appear here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative mx-auto size-36 shrink-0">
              <ChartContainer config={donutConfig} className="size-36">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="category" />} />
                  <Pie data={data} dataKey="count" nameKey="category" innerRadius={42} outerRadius={62} paddingAngle={2}>
                    {data.map((entry) => (
                      <Cell key={entry.category} fill={entry.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-heading text-lg leading-none font-bold tabular-nums">{total}</span>
                <span className="mt-0.5 text-[10px] text-muted-foreground">tasks</span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2">
              {data.map((c) => (
                <div key={c.category} className="flex items-center justify-between text-xs">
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
      </CardContent>
    </Card>
  )
}
