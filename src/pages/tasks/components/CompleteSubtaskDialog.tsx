import { useState } from "react"
import { api } from "@/lib/api"
import type { Subtask } from "@/lib/types"
import { FileDropzone } from "@/components/common/FileDropzone"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

export function CompleteSubtaskDialog({
  subtask,
  onClose,
  onDone,
}: {
  subtask: Subtask
  onClose: () => void
  onDone: () => void
}) {
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (files.length === 0) {
      setError("Proof of completion attachment is mandatory.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append("proof", files[0])
      await api.upload(`/api/subtasks/${subtask.id}/complete`, fd)
      toast.success(`Sub-task "${subtask.title}" completed with proof`)
      onDone()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to complete sub-task")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Complete Sub-task with Mandatory Proof</DialogTitle>
          <DialogDescription>{subtask.title}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-1.5">
            <Label>
              Proof of Completion Attachment <span className="text-destructive">*</span>
            </Label>
            <FileDropzone
              files={files}
              onChange={setFiles}
              label="Drop work proof here or click to upload"
              hint="Attach challan, computation sheet, acknowledgment, or screenshot (max 25 MB)"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={busy || files.length === 0}>
              {busy ? "Uploading Proof…" : "Upload Proof & Mark Complete"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
