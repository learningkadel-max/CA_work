import { useCallback, useEffect, useRef, useState } from "react"
import {
  RiCheckboxCircleLine,
  RiFileAddLine,
  RiDownload2Line,
  RiAttachmentLine,
  RiAddLine,
  RiRepeatLine,
  RiShieldCheckLine,
  RiArrowGoBackLine,
  RiAlertLine,
  RiPlayLine,
  RiChat3Line,
  RiHistoryLine,
  RiLockLine,
  RiSendPlaneLine,
  RiUploadCloud2Line,
  RiEditLine,
  RiCloseCircleLine,
} from "@remixicon/react"
import { api, downloadDocument } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  formatTaskCode,
  FREQUENCY_LABELS,
  isOverdue,
  STATUS_LABELS,
} from "@/lib/format"
import type { Frequency, Subtask, TaskDetail, TaskStatus, User } from "@/lib/types"
import {
  DocumentKindBadge,
  FrequencyBadge,
  PriorityBadge,
  SubtaskStatusBadge,
  TaskStatusBadge,
} from "@/components/common/StatusBadge"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "sonner"
import { CompleteSubtaskDialog } from "./CompleteSubtaskDialog"
import { CompleteTaskDialog } from "./CompleteTaskDialog"
import { DocumentRequestDialog } from "./DocumentRequestDialog"

const WORKFLOW_STEPS: TaskStatus[] = [
  "not_started",
  "in_progress",
  "pending_from_client",
  "under_review",
  "completed",
]

function EditTaskDialog({
  task,
  open,
  onOpenChange,
  onSaved,
}: {
  task: TaskDetail
  open: boolean
  onOpenChange: (v: boolean) => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    title: task.title,
    description: task.description || "",
    category: task.category || "",
    priority: task.priority,
    frequency: task.frequency,
    due_date: task.due_date || "",
  })
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setBusy(true)
    try {
      await api.patch(`/api/tasks/${task.id}`, {
        title: form.title.trim(),
        description: form.description,
        category: form.category,
        priority: form.priority,
        frequency: form.frequency,
        due_date: form.due_date || null,
      })
      toast.success("Assignment details updated")
      onSaved()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update assignment")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Assignment Details</DialogTitle>
          <DialogDescription>{formatTaskCode(task.id)} · Update scope, target date, priority or recurrence.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-task-title">Title</Label>
            <Input
              id="edit-task-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-task-cat">Category</Label>
              <Input
                id="edit-task-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-task-due">Target Due Date</Label>
              <Input
                id="edit-task-due"
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm({ ...form, priority: (v || "medium") as "high" | "medium" | "low" })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Frequency</Label>
              <Select
                value={form.frequency}
                onValueChange={(v) => setForm({ ...form, frequency: (v || "one-time") as Frequency })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(FREQUENCY_LABELS).map(([k, l]) => (
                    <SelectItem key={k} value={k}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-task-desc">Scope / Description</Label>
            <Textarea
              id="edit-task-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface TaskDetailContentProps {
  taskId: number
  compact?: boolean
  onNavigateTask?: (nextId: number) => void
  onChanged?: () => void
}

export function TaskDetailContent({ taskId, compact = false, onNavigateTask, onChanged }: TaskDetailContentProps) {
  const { user } = useAuth()
  const [task, setTask] = useState<TaskDetail | null>(null)
  const [employees, setEmployees] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showSubtaskForm, setShowSubtaskForm] = useState(false)
  const [newSubtask, setNewSubtask] = useState({ title: "", assignee_id: "", due_date: "" })
  const [completing, setCompleting] = useState<Subtask | null>(null)
  const [showDocRequest, setShowDocRequest] = useState(false)
  const [showCompleteTask, setShowCompleteTask] = useState(false)
  const [showEditTask, setShowEditTask] = useState(false)
  const [rejectTarget, setRejectTarget] = useState<{ id: number; item_name: string } | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [downloading, setDownloading] = useState<number | null>(null)
  const [uploadingReqId, setUploadingReqId] = useState<number | null>(null)
  const [uploadingWorkpaper, setUploadingWorkpaper] = useState(false)
  const [noteText, setNoteText] = useState("")
  const [noteInternal, setNoteInternal] = useState(true)
  const [sendingNote, setSendingNote] = useState(false)
  const [generatingNext, setGeneratingNext] = useState(false)

  const reqFileInputs = useRef<Record<number, HTMLInputElement | null>>({})
  const workpaperInput = useRef<HTMLInputElement | null>(null)

  const load = useCallback(() => {
    api
      .get<TaskDetail>(`/api/tasks/${taskId}`)
      .then((d) => {
        setTask(d)
        setError(null)
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load task"))
  }, [taskId])

  useEffect(() => {
    load()
    const timer = setInterval(load, 15000)
    return () => clearInterval(timer)
  }, [load])

  useEffect(() => {
    if (user?.role !== "client") {
      api
        .get<User[]>("/api/employees")
        .then((r) => setEmployees(r.filter((e) => e.active)))
        .catch(() => {})
    }
  }, [user])

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    )
  }

  if (!task) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  const refreshAll = () => {
    load()
    onChanged?.()
  }

  const isStaff = user?.role === "admin" || user?.role === "employee"
  const isOwner = user?.role === "admin" || task.owner_id === user?.id
  const isClient = user?.role === "client"
  const doneCount = task.subtasks.filter((s) => s.status === "completed").length
  const totalSubs = task.subtasks.length
  const pct = totalSubs > 0 ? Math.round((doneCount / totalSubs) * 100) : 0
  const canCompleteTask = isOwner && task.status === "under_review"
  const overdue = isOverdue(task.due_date, task.status)
  const currentStepIdx = WORKFLOW_STEPS.indexOf(task.status)
  const visibleDocs = isClient ? task.documents.filter((d) => d.kind === "final") : task.documents
  const pendingSubtasksCount = task.subtasks.filter((s) => s.status !== "completed").length
  const pendingDocsCount = task.requests.filter((r) => r.status === "pending").length
  const hasFinalDeliverable = task.documents.some((d) => d.kind === "final")

  const addSubtask = async () => {
    if (!newSubtask.title.trim()) return
    try {
      await api.post(`/api/tasks/${task.id}/subtasks`, {
        title: newSubtask.title.trim(),
        assignee_id:
          newSubtask.assignee_id && newSubtask.assignee_id !== "__later__" ? Number(newSubtask.assignee_id) : undefined,
        due_date: newSubtask.due_date || undefined,
      })
      toast.success("Sub-task added")
      setNewSubtask({ title: "", assignee_id: "", due_date: "" })
      setShowSubtaskForm(false)
      refreshAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add sub-task")
    }
  }

  const download = async (docId: number, name: string) => {
    setDownloading(docId)
    try {
      await downloadDocument(docId, name)
    } catch {
      toast.error("Could not download this document.")
    } finally {
      setDownloading(null)
    }
  }

  const clientUploadRequest = async (reqId: number, file: File | undefined) => {
    if (!file) return
    if (file.size > 25 * 1024 * 1024) {
      toast.error("File exceeds the 25 MB limit.")
      return
    }
    setUploadingReqId(reqId)
    try {
      const fd = new FormData()
      fd.append("file", file)
      await api.upload(`/api/document-requests/${reqId}/upload`, fd)
      toast.success(`Uploaded "${file.name}"`)
      refreshAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setUploadingReqId(null)
      if (reqFileInputs.current[reqId]) reqFileInputs.current[reqId]!.value = ""
    }
  }

  const rejectDocument = async () => {
    if (!rejectTarget) return
    try {
      await api.post(`/api/document-requests/${rejectTarget.id}/reject`, { reason: rejectReason.trim() })
      toast.success(`Requested re-upload for "${rejectTarget.item_name}"`)
      setRejectTarget(null)
      setRejectReason("")
      refreshAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to request re-upload")
    }
  }

  const uploadWorkpaper = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 25 * 1024 * 1024) {
      toast.error("File exceeds the 25 MB limit.")
      return
    }
    setUploadingWorkpaper(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("kind", "other")
      await api.upload(`/api/tasks/${task.id}/documents`, fd)
      toast.success(`Attached "${file.name}"`)
      refreshAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Attachment failed")
    } finally {
      setUploadingWorkpaper(false)
      if (workpaperInput.current) workpaperInput.current.value = ""
    }
  }

  const reassignOwner = async (ownerId: string) => {
    try {
      await api.patch(`/api/tasks/${task.id}`, {
        owner_id: ownerId === "__unassigned__" ? null : Number(ownerId),
      })
      toast.success("Task TL / Owner updated")
      refreshAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to reassign owner")
    }
  }

  const delegateSubtask = async (subtaskId: number, assigneeId: string) => {
    try {
      await api.patch(`/api/subtasks/${subtaskId}`, {
        assignee_id: assigneeId === "__unassigned__" ? null : Number(assigneeId),
      })
      toast.success("Sub-task delegation updated")
      refreshAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delegate sub-task")
    }
  }

  const updateSubtaskStatus = async (subtaskId: number, status: "in_progress") => {
    try {
      await api.patch(`/api/subtasks/${subtaskId}`, { status })
      toast.success("Sub-task status updated")
      refreshAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update sub-task")
    }
  }

  const postNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!noteText.trim()) return
    setSendingNote(true)
    try {
      await api.post(`/api/tasks/${task.id}/notes`, {
        body: noteText.trim(),
        is_internal: isClient ? false : noteInternal,
      })
      setNoteText("")
      toast.success(isClient || !noteInternal ? "Message posted" : "Internal note added")
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to post message")
    } finally {
      setSendingNote(false)
    }
  }

  const generateNextPeriod = async () => {
    setGeneratingNext(true)
    try {
      const res = await api.post<{ nextRecurringTaskId: number }>(`/api/tasks/${task.id}/next-period`)
      toast.success("Next period task generated")
      onChanged?.()
      onNavigateTask?.(res.nextRecurringTaskId)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate next period")
    } finally {
      setGeneratingNext(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="font-mono text-xs font-semibold">
              {formatTaskCode(task.id)}
            </Badge>
            <h2 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">{task.title}</h2>
            {overdue && (
              <Badge variant="destructive" className="gap-1">
                <RiAlertLine className="size-3" />
                Overdue
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {task.client.name}
            {task.client.business_name ? ` · ${task.client.business_name}` : ""}
            {task.category ? ` · ${task.category}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isOwner && task.status !== "completed" && (
            <Button size="xs" variant="outline" onClick={() => setShowEditTask(true)}>
              <RiEditLine className="size-3.5" />
              Edit
            </Button>
          )}
          <FrequencyBadge frequency={task.frequency} />
          <PriorityBadge priority={task.priority} />
          <TaskStatusBadge status={task.status} />
        </div>
      </div>

      {/* Live 5-Stage Stepper */}
      <Card className="py-3.5">
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {WORKFLOW_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx
              const active = idx === currentStepIdx
              return (
                <div key={step} className="flex items-center gap-2">
                  <div
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      active
                        ? "bg-primary text-primary-foreground ring-4 ring-primary/15"
                        : reached
                          ? "bg-secondary text-secondary-foreground"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {idx < currentStepIdx || task.status === "completed" ? "✓" : idx + 1}
                  </div>
                  <span
                    className={`truncate text-xs ${
                      active ? "font-semibold text-foreground" : reached ? "font-medium" : "text-muted-foreground"
                    }`}
                  >
                    {STATUS_LABELS[step]}
                  </span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className={compact ? "space-y-5" : "grid gap-6 lg:grid-cols-3"}>
        <div className={compact ? "space-y-5" : "space-y-6 lg:col-span-2"}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assignment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted-foreground">TL / Task Owner</dt>
                  <dd className="mt-1">
                    {isOwner && task.status !== "completed" ? (
                      <Select
                        value={task.owner_id ? String(task.owner_id) : "__unassigned__"}
                        onValueChange={(v) => reassignOwner(v || "__unassigned__")}
                      >
                        <SelectTrigger size="sm" className="w-full max-w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__unassigned__">Unassigned</SelectItem>
                          {employees.map((e) => (
                            <SelectItem key={e.id} value={String(e.id)}>
                              {e.name} ({e.designation || "Junior"})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="font-medium">{task.owner?.name || "Unassigned"}</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Frequency</dt>
                  <dd className="mt-1 font-medium">{FREQUENCY_LABELS[task.frequency]}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Target Due Date</dt>
                  <dd className={`mt-1 font-medium tabular-nums ${overdue ? "text-destructive" : ""}`}>
                    {formatDate(task.due_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Start Date</dt>
                  <dd className="mt-1 tabular-nums">{formatDate(task.start_date)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Created</dt>
                  <dd className="mt-1 tabular-nums">{formatDate(task.created_at)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Completed On</dt>
                  <dd className="mt-1 tabular-nums">{formatDate(task.completed_at)}</dd>
                </div>
              </dl>

              {task.description && <div className="border-t pt-3 text-sm text-muted-foreground">{task.description}</div>}

              {task.review_notes && (
                <div className="rounded-lg border bg-muted/40 px-3.5 py-2.5 text-sm">
                  <span className="font-semibold">TL Review Notes:</span> {task.review_notes}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-base">
                  Sub-tasks &amp; Delegation ({doneCount}/{totalSubs} completed)
                </CardTitle>
                <CardDescription>
                  {isClient
                    ? `${doneCount} of ${totalSubs} milestone(s) reviewed and completed.`
                    : "Every sub-task requires a mandatory completion proof attachment before closing."}
                </CardDescription>
              </div>
              {isStaff && task.status !== "completed" && (
                <Button size="sm" variant="outline" onClick={() => setShowSubtaskForm((v) => !v)}>
                  <RiAddLine className="size-4" />
                  Add Sub-task
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {totalSubs > 0 && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                    <span>Execution Progress</span>
                    <span>{pct}%</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              )}

              {showSubtaskForm && (
                <div className="grid gap-2.5 rounded-xl border bg-muted/30 p-3 sm:grid-cols-[1fr_170px_140px_auto]">
                  <Input
                    placeholder="Sub-task title"
                    value={newSubtask.title}
                    onChange={(e) => setNewSubtask({ ...newSubtask, title: e.target.value })}
                  />
                  <Select
                    value={newSubtask.assignee_id || "__later__"}
                    onValueChange={(v) => setNewSubtask({ ...newSubtask, assignee_id: v || "__later__" })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Assign later" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__later__">Assign later</SelectItem>
                      {employees.map((e) => (
                        <SelectItem key={e.id} value={String(e.id)}>
                          {e.name} ({e.designation || "Junior"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="date"
                    value={newSubtask.due_date}
                    onChange={(e) => setNewSubtask({ ...newSubtask, due_date: e.target.value })}
                  />
                  <Button size="sm" onClick={addSubtask} disabled={!newSubtask.title.trim()}>
                    Add
                  </Button>
                </div>
              )}

              {task.subtasks.length === 0 ? (
                <Empty className="border bg-muted/20 py-8">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <RiCheckboxCircleLine className="size-5 text-muted-foreground" />
                    </EmptyMedia>
                    <EmptyTitle>No sub-tasks yet</EmptyTitle>
                    <EmptyDescription>Break this engagement down to delegate steps to staff.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="space-y-2.5">
                  {task.subtasks.map((s) => (
                    <div
                      key={s.id}
                      className={`flex flex-wrap items-center gap-3 rounded-xl border p-3.5 transition-colors ${
                        s.status === "completed" ? "bg-emerald-50/40 dark:bg-emerald-950/15" : "bg-background"
                      }`}
                    >
                      {!isClient ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <span>
                                <Checkbox
                                  checked={s.status === "completed"}
                                  disabled={
                                    s.status === "completed" ||
                                    task.status === "completed" ||
                                    !(s.assignee_id === user?.id || isOwner)
                                  }
                                  onCheckedChange={() => {
                                    if (s.status !== "completed" && (s.assignee_id === user?.id || isOwner)) {
                                      setCompleting(s)
                                    }
                                  }}
                                  aria-label={`Complete ${s.title} with proof`}
                                />
                              </span>
                            }
                          />
                          <TooltipContent side="top">
                            {s.status === "completed"
                              ? "Completed with proof attached"
                              : s.assignee_id === user?.id || isOwner
                                ? "Click to attach mandatory proof & complete"
                                : "Assigned to another employee"}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <span
                          className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            s.status === "completed"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {s.status === "completed" ? "✓" : "•"}
                        </span>
                      )}

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-sm font-medium text-foreground">{s.title}</div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {s.due_date && <span className="tabular-nums">Due {formatDate(s.due_date)}</span>}
                          {s.completed_at && (
                            <span className="tabular-nums">Completed {formatDateTime(s.completed_at)}</span>
                          )}
                        </div>
                        {s.proof_name && s.proof_document_id && !isClient && (
                          <button
                            type="button"
                            onClick={() => download(s.proof_document_id!, s.proof_name!)}
                            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            <RiAttachmentLine className="size-3.5" />
                            Proof: {s.proof_name}
                          </button>
                        )}
                      </div>

                      {!isClient ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {isOwner && s.status !== "completed" ? (
                            <Select
                              value={s.assignee_id ? String(s.assignee_id) : "__unassigned__"}
                              onValueChange={(v) => delegateSubtask(s.id, v || "__unassigned__")}
                            >
                              <SelectTrigger size="sm" className="w-40">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="__unassigned__">Unassigned</SelectItem>
                                {employees.map((e) => (
                                  <SelectItem key={e.id} value={String(e.id)}>
                                    {e.name} ({e.designation || "Junior"})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-xs text-muted-foreground">{s.assignee_name || "Unassigned"}</span>
                          )}

                          {s.status !== "completed" && (s.assignee_id === user?.id || isOwner) && (
                            <>
                              {s.status === "not_started" && (
                                <Button size="sm" variant="outline" onClick={() => updateSubtaskStatus(s.id, "in_progress")}>
                                  <RiPlayLine className="size-3.5" />
                                  Start
                                </Button>
                              )}
                              <Button size="sm" onClick={() => setCompleting(s)}>
                                Complete…
                              </Button>
                            </>
                          )}

                          {isOwner && s.status === "completed" && task.status !== "completed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateSubtaskStatus(s.id, "in_progress")}
                              title="Return sub-task for rework"
                            >
                              <RiArrowGoBackLine className="size-3.5" />
                              Return
                            </Button>
                          )}
                        </div>
                      ) : (
                        <SubtaskStatusBadge status={s.status} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          {isStaff && (
            <Card className="border-primary/20 bg-secondary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <RiShieldCheckLine className="size-4 text-primary" />
                  Workflow &amp; Release Gate
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {task.status !== "completed" && (
                  <>
                    <Alert className="bg-card">
                      <RiLockLine className="size-4 text-primary" />
                      <AlertTitle className="text-xs font-semibold">Completion Requirements</AlertTitle>
                      <AlertDescription className="mt-1 space-y-1 text-xs">
                        <div
                          className={
                            pendingSubtasksCount === 0 && totalSubs > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground"
                          }
                        >
                          {pendingSubtasksCount === 0 && totalSubs > 0
                            ? `✓ All ${totalSubs} sub-task(s) completed with proof`
                            : `• ${pendingSubtasksCount} sub-task(s) still open`}
                        </div>
                        <div
                          className={
                            pendingDocsCount === 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }
                        >
                          {pendingDocsCount === 0
                            ? "✓ No pending client document requests"
                            : `• ${pendingDocsCount} client document request(s) pending`}
                        </div>
                        <div
                          className={
                            hasFinalDeliverable ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                          }
                        >
                          {hasFinalDeliverable
                            ? "✓ Final completion deliverable attached"
                            : "• Final completion document required at close"}
                        </div>
                      </AlertDescription>
                    </Alert>

                    <Button variant="outline" className="w-full justify-start gap-2" onClick={() => setShowDocRequest(true)}>
                      <RiFileAddLine className="size-4 text-primary" />
                      Request Documents from Client
                    </Button>
                    {canCompleteTask && (
                      <Button className="w-full justify-start gap-2" onClick={() => setShowCompleteTask(true)}>
                        <RiCheckboxCircleLine className="size-4" />
                        Review &amp; Complete Task
                      </Button>
                    )}
                  </>
                )}

                {isOwner && task.frequency !== "one-time" && (
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    disabled={generatingNext}
                    onClick={generateNextPeriod}
                  >
                    <RiRepeatLine className="size-4 text-primary" />
                    {generatingNext ? "Generating…" : `Generate Next ${FREQUENCY_LABELS[task.frequency]} Period`}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {isClient ? "Documents Needed from You" : "Document Requests"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {task.requests.length === 0 ? (
                <p className="text-sm text-muted-foreground">No documents requested for this task.</p>
              ) : (
                <div className="divide-y text-sm">
                  {task.requests.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{r.item_name}</div>
                        <div className="text-xs text-muted-foreground">Requested by {r.requested_by_name}</div>
                      </div>
                      {isClient ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            ref={(el) => {
                              reqFileInputs.current[r.id] = el
                            }}
                            type="file"
                            className="hidden"
                            onChange={(e) => clientUploadRequest(r.id, e.target.files?.[0])}
                          />
                          {r.status === "uploaded" && (
                            <Badge
                              variant="outline"
                              className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            >
                              Uploaded
                            </Badge>
                          )}
                          <Button
                            size="xs"
                            variant={r.status === "uploaded" ? "outline" : "default"}
                            disabled={uploadingReqId === r.id}
                            onClick={() => reqFileInputs.current[r.id]?.click()}
                          >
                            <RiUploadCloud2Line className="size-3.5" />
                            {uploadingReqId === r.id ? "Uploading…" : r.status === "uploaded" ? "Replace" : "Upload"}
                          </Button>
                        </div>
                      ) : r.status === "uploaded" ? (
                        <div className="flex items-center gap-1">
                          {r.uploaded_document_id && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => download(r.uploaded_document_id!, r.uploaded_file_name || "document")}
                            >
                              <RiDownload2Line className="size-3.5" />
                              File
                            </Button>
                          )}
                          {task.status !== "completed" && (
                            <Button
                              size="icon-xs"
                              variant="ghost"
                              title="Request re-upload from client"
                              onClick={() => setRejectTarget({ id: r.id, item_name: r.item_name })}
                            >
                              <RiCloseCircleLine className="size-3.5 text-amber-600" />
                            </Button>
                          )}
                        </div>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        >
                          Pending
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">{isClient ? "Completion Documents" : "Task Documents"}</CardTitle>
              {isStaff && task.status !== "completed" && (
                <>
                  <input
                    ref={workpaperInput}
                    type="file"
                    className="hidden"
                    onChange={(e) => uploadWorkpaper(e.target.files?.[0])}
                  />
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={uploadingWorkpaper}
                    onClick={() => workpaperInput.current?.click()}
                  >
                    <RiUploadCloud2Line className="size-3.5" />
                    {uploadingWorkpaper ? "Uploading…" : "Attach"}
                  </Button>
                </>
              )}
            </CardHeader>
            <CardContent>
              {visibleDocs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {isClient
                    ? "Final deliverables will appear here once your CA team completes the review."
                    : "No documents attached yet."}
                </p>
              ) : (
                <div className="divide-y text-sm">
                  {visibleDocs.map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0 space-y-1">
                        <div className="truncate font-medium">{d.original_name}</div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <DocumentKindBadge kind={d.kind} />
                          <span>{formatFileSize(d.size)}</span>
                        </div>
                      </div>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={downloading === d.id}
                        aria-label={`Download ${d.original_name}`}
                        onClick={() => download(d.id, d.original_name)}
                      >
                        <RiDownload2Line className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <RiChat3Line className="size-4 text-primary" />
                {isClient ? "Messages with Your Team" : "Notes & Client Messages"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={postNote} className="space-y-2.5">
                <Textarea
                  rows={2}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={isClient ? "Write a message to your CA team…" : "Add internal note or client message…"}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {!isClient ? (
                    <RadioGroup
                      value={noteInternal ? "internal" : "client"}
                      onValueChange={(v) => setNoteInternal(v === "internal")}
                      className="flex flex-wrap items-center gap-3"
                    >
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                        <RadioGroupItem value="internal" />
                        <RiLockLine className="size-3.5 text-muted-foreground" />
                        <span>Internal Note</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                        <RadioGroupItem value="client" />
                        <span>Client Visible</span>
                      </label>
                    </RadioGroup>
                  ) : (
                    <span className="text-xs text-muted-foreground">Visible to your CA team</span>
                  )}
                  <Button type="submit" size="sm" disabled={sendingNote || !noteText.trim()}>
                    <RiSendPlaneLine className="size-3.5" />
                    {sendingNote ? "Sending…" : "Post"}
                  </Button>
                </div>
              </form>

              {!task.notes || task.notes.length === 0 ? (
                <p className="text-xs text-muted-foreground">No messages yet.</p>
              ) : (
                <div className="divide-y">
                  {task.notes.map((n) => (
                    <div key={n.id} className="py-2.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium">{n.author_name}</span>
                          {n.is_internal ? (
                            <Badge variant="outline" className="gap-1 text-[10px]">
                              <RiLockLine className="size-2.5" />
                              Internal
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px]">
                              Client
                            </Badge>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {formatDateTime(n.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-xs text-foreground/90">{n.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {!isClient && (
            <Card>
              <CardContent className="p-0">
                <Accordion defaultValue={["history"]} className="w-full px-5">
                  <AccordionItem value="history" className="border-b-0">
                    <AccordionTrigger className="py-4 hover:no-underline">
                      <span className="flex items-center gap-2 font-heading text-base font-semibold">
                        <RiHistoryLine className="size-4 text-primary" />
                        Activity History
                        {task.activity && task.activity.length > 0 && (
                          <Badge variant="secondary" className="tabular-nums">
                            {task.activity.length}
                          </Badge>
                        )}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4">
                      {!task.activity || task.activity.length === 0 ? (
                        <Empty className="border bg-muted/20 py-6">
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <RiHistoryLine className="size-4 text-muted-foreground" />
                            </EmptyMedia>
                            <EmptyTitle>No activity logged yet</EmptyTitle>
                            <EmptyDescription>Actions on this assignment will appear here.</EmptyDescription>
                          </EmptyHeader>
                        </Empty>
                      ) : (
                        <div className="divide-y text-xs">
                          {task.activity.map((a) => (
                            <div key={a.id} className="flex items-center justify-between gap-2 py-2">
                              <span>
                                <strong>{a.user_name || "System"}</strong>{" "}
                                <span className="font-mono text-muted-foreground">{a.action}</span>
                                {a.detail ? ` — ${a.detail}` : ""}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                                {formatDateTime(a.created_at)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {completing && (
        <CompleteSubtaskDialog subtask={completing} onClose={() => setCompleting(null)} onDone={refreshAll} />
      )}
      <DocumentRequestDialog
        taskId={task.id}
        subtasks={task.subtasks}
        open={showDocRequest}
        onOpenChange={setShowDocRequest}
        onDone={refreshAll}
      />
      <CompleteTaskDialog
        task={task}
        open={showCompleteTask}
        onOpenChange={setShowCompleteTask}
        onDone={refreshAll}
      />
      <EditTaskDialog
        key={`${task.id}-${task.title}-${task.due_date || ""}-${task.priority}-${task.frequency}`}
        task={task}
        open={showEditTask}
        onOpenChange={setShowEditTask}
        onSaved={refreshAll}
      />
      <Dialog open={!!rejectTarget} onOpenChange={(v) => !v && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request Re-upload</DialogTitle>
            <DialogDescription>
              Ask the client to re-upload &ldquo;{rejectTarget?.item_name}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">Reason / Remarks</Label>
              <Textarea
                id="reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Uploaded statement is blurred / missing November transactions"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button onClick={rejectDocument}>Send Re-upload Request</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
