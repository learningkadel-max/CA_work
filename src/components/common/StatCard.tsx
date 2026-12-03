import type { ReactNode } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: number | string
  hint?: string
  icon?: ReactNode
  tone?: "default" | "success" | "warning" | "danger" | "info" | "purple"
  onClick?: () => void
  className?: string
}

const TONE_MAP: Record<NonNullable<StatCardProps["tone"]>, { iconBg: string; val: string }> = {
  default: { iconBg: "bg-primary/10 text-primary", val: "text-foreground" },
  success: { iconBg: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400", val: "text-emerald-600 dark:text-emerald-400" },
  warning: { iconBg: "bg-amber-500/12 text-amber-600 dark:text-amber-400", val: "text-amber-600 dark:text-amber-400" },
  danger: { iconBg: "bg-destructive/12 text-destructive", val: "text-destructive" },
  info: { iconBg: "bg-sky-500/12 text-sky-600 dark:text-sky-400", val: "text-sky-600 dark:text-sky-400" },
  purple: { iconBg: "bg-violet-500/12 text-violet-600 dark:text-violet-400", val: "text-violet-600 dark:text-violet-400" },
}

export function StatCard({ label, value, hint, icon, tone = "default", onClick, className }: StatCardProps) {
  const styles = TONE_MAP[tone]
  return (
    <Card
      onClick={onClick}
      className={cn(
        "py-4 transition-all",
        onClick && "cursor-pointer hover:border-primary/40 hover:shadow-md",
        className
      )}
    >
      <CardContent className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
          <p className={cn("font-heading text-2xl font-bold tracking-tight tabular-nums", styles.val)}>{value}</p>
          {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
        {icon && (
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", styles.iconBg)}>
            {icon}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
