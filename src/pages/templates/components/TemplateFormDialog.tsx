import { useState } from "react"
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react"
import { api } from "@/lib/api"
import { FREQUENCY_LABELS } from "@/lib/format"
import type { Frequency, TaskTemplate } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

export function TemplateFormDialog({
  onClose,
  onSaved,
  editing,
}: {
  onClose: () => void
  onSaved: () => void
  editing: TaskTemplate | null
}) {
  const [form, setForm] = useState(() =>
    editing
      ? {
          name: editing.name,
          category: editing.category || "",
          description: editing.description || "",
          default_frequency: editing.default_frequency,
        }
      : { name: "", category: "", description: "", default_frequency: "one-time" as Frequency }
  )
  const [subtasks, setSubtasks] = useState<string[]>(() =>
    editing && editing.subtasks.length > 0 ? editing.subtasks.map((s) => s.title) : [""]
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setError("Template name is required.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        subtasks: subtasks.map((s) => s.trim()).filter(Boolean),
      }
      if (editing) await api.patch(`/api/templates/${editing.id}`, payload)
      else await api.post("/api/templates", payload)
      toast.success(editing ? "Template updated" : "Template created")
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save template")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit Template — ${editing.name}` : "Create a service template"}</DialogTitle>
          <DialogDescription>
            Predefined templates automatically populate standard sub-tasks and frequency defaults when creating tasks.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tmpl-name">
                Template Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tmpl-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. GSTR-9 Annual Return"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tmpl-cat">Practice Service</Label>
              <Input
                id="tmpl-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="GST, Income Tax, TDS, Audit…"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Default Recurrence</Label>
              <Select
                value={form.default_frequency}
                onValueChange={(v) => setForm({ ...form, default_frequency: (v || "one-time") as Frequency })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(FREQUENCY_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tmpl-desc">Description</Label>
              <Textarea
                id="tmpl-desc"
                rows={1}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Standard Sub-tasks</Label>
              <Button type="button" variant="outline" size="xs" onClick={() => setSubtasks([...subtasks, ""])}>
                <RiAddLine className="size-3.5" />
                Add Step
              </Button>
            </div>
            <div className="space-y-2">
              {subtasks.map((s, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 text-center font-mono text-xs text-muted-foreground">{idx + 1}.</span>
                  <Input
                    value={s}
                    placeholder={`Sub-task step ${idx + 1}`}
                    onChange={(e) => setSubtasks(subtasks.map((val, i) => (i === idx ? e.target.value : val)))}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={subtasks.length === 1}
                    onClick={() => setSubtasks(subtasks.filter((_, i) => i !== idx))}
                    aria-label="Remove step"
                  >
                    <RiDeleteBinLine className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !form.name.trim()}>
              {busy ? "Saving…" : editing ? "Save Changes" : "Create Template"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
