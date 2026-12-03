import { useState } from "react"
import { Link } from "react-router-dom"
import { RiCheckboxCircleLine, RiRepeatLine } from "@remixicon/react"
import { api } from "@/lib/api"
import { FREQUENCY_LABELS } from "@/lib/format"
import type { TaskDetail } from "@/lib/types"
import { FileDropzone } from "@/components/common/FileDropzone"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

export function CompleteTaskDialog({
  task,
  open,
  onOpenChange,
  onDone,
}: {
  task: TaskDetail
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: () => void
}) {
  const [files, setFiles] = useState<File[]>([])
  const [notes, setNotes] = useState(task.review_notes || "")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ nextRecurringTaskId: number | null } | null>(null)

  const hasExistingFinal = task.documents.some((d) => d.kind === "final")

  const submit = async () => {
    if (files.length === 0 && !hasExistingFinal) {
      setError("Attach at least one final completion document for the client.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const fd = new FormData()
      files.forEach((f) => fd.append("documents", f))
      fd.append("review_notes", notes)
      const res = await api.upload<{ ok: boolean; nextRecurringTaskId: number | null }>(`/api/tasks/${task.id}/complete`, fd)
      setResult(res)
      toast.success("Task reviewed, completed & released to client!")
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to complete task")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setResult(null)
        onOpenChange(v)
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>TL Review &amp; Final Release</DialogTitle>
          <DialogDescription>
            All {task.subtasks.length} sub-task(s) are completed. Attach final deliverables to release this engagement
            to the client portal.
          </DialogDescription>
        </DialogHeader>
        {result ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <div className="flex items-center gap-2 font-semibold">
                <RiCheckboxCircleLine className="size-4" />
                Task Completed &amp; Released
              </div>
              <p className="mt-1 text-xs">
                The client has been notified and can now download the final completion documents.
              </p>
            </div>
            {result.nextRecurringTaskId && (
              <div className="rounded-xl border border-primary/20 bg-secondary/50 px-3.5 py-3 text-xs text-secondary-foreground">
                <div className="flex items-center gap-1.5 font-semibold">
                  <RiRepeatLine className="size-4 text-primary" />
                  Next {FREQUENCY_LABELS[task.frequency]} Cycle Created
                </div>
                <Link
                  to={`/tasks/${result.nextRecurringTaskId}`}
                  onClick={() => onOpenChange(false)}
                  className="mt-1.5 inline-block font-semibold text-primary hover:underline"
                >
                  Open next period&apos;s task →
                </Link>
              </div>
            )}
            <Button onClick={() => onOpenChange(false)} className="w-full">
              Close
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label>
                Final Completion Deliverables <span className="text-destructive">*</span>
              </Label>
              <FileDropzone
                files={files}
                onChange={setFiles}
                multiple
                label="Drop filed return, acknowledgment, or audit report"
                hint="These files become downloadable on the client portal (max 25 MB each)"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tl-review-notes">TL Review Remarks (visible on task record)</Label>
              <Textarea
                id="tl-review-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. GSTR-3B verified against GSTR-2B and filed under ARN…"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={submit} disabled={busy || (files.length === 0 && !hasExistingFinal)}>
                {busy ? "Finalizing…" : "Attach Documents & Complete Task"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
