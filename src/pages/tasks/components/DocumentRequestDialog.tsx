import { useState } from "react"
import { api } from "@/lib/api"
import type { Subtask } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

const DOC_PRESETS = [
  "Bank Statement",
  "Sales Register",
  "Purchase Register",
  "GSTR-2B Reconciliation",
  "Form 16 / 26AS / AIS",
  "Trial Balance & Ledgers",
]

export function DocumentRequestDialog({
  taskId,
  subtasks,
  open,
  onOpenChange,
  onDone,
}: {
  taskId: number
  subtasks: Subtask[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: () => void
}) {
  const [items, setItems] = useState("")
  const [subtaskId, setSubtaskId] = useState("__whole__")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const addPreset = (preset: string) => {
    const existing = items
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
    if (!existing.includes(preset)) {
      setItems([...existing, preset].join("\n"))
    }
  }

  const submit = async () => {
    const list = items
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
    if (list.length === 0) {
      setError("Enter at least one required document.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.post(`/api/tasks/${taskId}/document-requests`, {
        items: list,
        subtask_id: subtaskId !== "__whole__" ? Number(subtaskId) : undefined,
      })
      toast.success(`Requested ${list.length} document(s) from client`)
      setItems("")
      setSubtaskId("__whole__")
      onDone()
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send document request")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request Documents from Client</DialogTitle>
          <DialogDescription>
            The client will receive an email &amp; portal notification with this itemized checklist.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Link to Sub-task (optional)</Label>
            <Select value={subtaskId} onValueChange={(v) => setSubtaskId(v || "__whole__")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__whole__">Whole task</SelectItem>
                {subtasks
                  .filter((s) => s.status !== "completed")
                  .map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.title}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Quick Presets</Label>
            <div className="flex flex-wrap gap-1.5">
              {DOC_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => addPreset(p)}
                  className="rounded-full border bg-muted/50 px-2.5 py-1 text-xs transition-colors hover:border-primary/40 hover:bg-secondary"
                >
                  + {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="doc-req-list">
              Required Documents (one per line) <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="doc-req-list"
              rows={5}
              value={items}
              onChange={(e) => setItems(e.target.value)}
              placeholder={"Bank statement — Nov 2026\nPurchase register\nSales invoices"}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={busy}>
              {busy ? "Sending…" : "Send Request to Client"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
