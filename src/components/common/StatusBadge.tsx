import {
  RiCheckboxCircleLine,
  RiTimeLine,
  RiPlayCircleLine,
  RiEyeLine,
  RiAlertLine,
  RiRepeatLine,
  RiShieldUserLine,
  RiUserLine,
  RiBuilding2Line,
  RiFileCheckLine,
  RiFileUploadLine,
  RiFileTextLine,
} from "@remixicon/react"
import { Badge } from "@/components/ui/badge"
import { FREQUENCY_LABELS, KIND_LABELS, STATUS_LABELS, SUBTASK_STATUS_LABELS } from "@/lib/format"
import type { Frequency, Role, SubtaskStatus, TaskStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

const TASK_STATUS_STYLE: Record<TaskStatus, string> = {
  not_started: "border-zinc-200 bg-zinc-100/80 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300",
  in_progress: "border-primary/20 bg-secondary text-secondary-foreground dark:border-primary/30",
  pending_from_client: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300",
  under_review: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300",
}

export function TaskStatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  const Icon =
    status === "completed"
      ? RiCheckboxCircleLine
      : status === "under_review"
        ? RiEyeLine
        : status === "pending_from_client"
          ? RiAlertLine
          : status === "in_progress"
            ? RiPlayCircleLine
            : RiTimeLine

  return (
    <Badge variant="outline" className={cn("gap-1 font-medium", TASK_STATUS_STYLE[status], className)}>
      <Icon className="size-3" />
      {STATUS_LABELS[status]}
    </Badge>
  )
}

export function SubtaskStatusBadge({ status, className }: { status: SubtaskStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn("gap-1 font-medium", TASK_STATUS_STYLE[status], className)}>
      {status === "completed" ? <RiCheckboxCircleLine className="size-3" /> : <RiTimeLine className="size-3" />}
      {SUBTASK_STATUS_LABELS[status]}
    </Badge>
  )
}

const PRIORITY_STYLE: Record<string, string> = {
  high: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300",
  medium: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300",
  low: "border-zinc-200 bg-zinc-100/80 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300",
}

export function PriorityBadge({ priority }: { priority: "high" | "medium" | "low" }) {
  return (
    <Badge variant="outline" className={cn("capitalize", PRIORITY_STYLE[priority] || PRIORITY_STYLE.medium)}>
      {priority}
    </Badge>
  )
}

export function FrequencyBadge({ frequency }: { frequency: Frequency }) {
  return (
    <Badge variant="secondary" className="gap-1 font-normal">
      {frequency !== "one-time" && <RiRepeatLine className="size-3 text-primary" />}
      {FREQUENCY_LABELS[frequency]}
    </Badge>
  )
}

export function RoleBadge({ role }: { role: Role | string }) {
  const styles: Record<string, string> = {
    admin: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300",
    employee: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300",
    client: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300",
  }
  const Icon = role === "admin" ? RiShieldUserLine : role === "client" ? RiBuilding2Line : RiUserLine
  return (
    <Badge variant="outline" className={cn("gap-1 capitalize", styles[role] || "")}>
      <Icon className="size-3" />
      {role}
    </Badge>
  )
}

export function DocumentKindBadge({ kind }: { kind: string }) {
  const styles: Record<string, string> = {
    final: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300",
    proof: "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-300",
    client_upload: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300",
    other: "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  }
  const Icon = kind === "final" ? RiFileCheckLine : kind === "client_upload" ? RiFileUploadLine : RiFileTextLine
  return (
    <Badge variant="outline" className={cn("gap-1", styles[kind] || styles.other)}>
      <Icon className="size-3" />
      {KIND_LABELS[kind] || kind}
    </Badge>
  )
}
