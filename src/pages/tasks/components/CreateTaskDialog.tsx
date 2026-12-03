import { useEffect, useState } from "react"
import { RiRepeatLine } from "@remixicon/react"
import { api } from "@/lib/api"
import { FREQUENCY_LABELS } from "@/lib/format"
import type { Client, Frequency, TaskTemplate, User } from "@/lib/types"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

export function CreateTaskDialog({
  open,
  onOpenChange,
  onCreated,
  initialClientId,
  initialTemplateId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (id: number) => void
  initialClientId?: string
  initialTemplateId?: string
}) {
  const [clients, setClients] = useState<Client[]>([])
  const [employees, setEmployees] = useState<User[]>([])
  const [templates, setTemplates] = useState<TaskTemplate[]>([])
  const [form, setForm] = useState({
    client_id: initialClientId || "",
    template_id: initialTemplateId || "",
    title: "",
    description: "",
    category: "",
    owner_id: "",
    priority: "medium",
    frequency: "one-time" as Frequency,
    start_date: new Date().toISOString().slice(0, 10),
    due_date: "",
  })
  const [customSubtasks, setCustomSubtasks] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    api.get<Client[]>("/api/clients").then((r) => setClients(r.filter((c) => c.active))).catch(() => {})
    api.get<User[]>("/api/employees").then((r) => setEmployees(r.filter((e) => e.active))).catch(() => {})
    api
      .get<TaskTemplate[]>("/api/templates")
      .then((r) => {
        const active = r.filter((t) => t.active)
        setTemplates(active)
        if (initialTemplateId) {
          const tmpl = active.find((x) => String(x.id) === initialTemplateId)
          if (tmpl) {
            setForm((f) => ({
              ...f,
              template_id: initialTemplateId,
              title: f.title || tmpl.name,
              description: f.description || tmpl.description || "",
              category: f.category || tmpl.category || "",
              frequency: tmpl.default_frequency,
            }))
          }
        }
      })
      .catch(() => {})
  }, [open, initialTemplateId])

  const template = templates.find((t) => String(t.id) === form.template_id)

  const pickTemplate = (id: string) => {
    const cleanId = id === "__custom__" ? "" : id
    const t = templates.find((x) => String(x.id) === cleanId)
    setForm((f) => ({
      ...f,
      template_id: cleanId,
      title: t ? t.name : f.title,
      description: t?.description || "",
      category: t?.category || f.category,
      frequency: t ? t.default_frequency : f.frequency,
    }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.client_id || !form.title.trim()) {
      setError("Client and Task Title are required.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const subtasks = customSubtasks
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
      const created = await api.post<{ id: number }>("/api/tasks", {
        client_id: Number(form.client_id),
        template_id: form.template_id ? Number(form.template_id) : undefined,
        title: form.title.trim(),
        description: form.description || undefined,
        category: form.category || undefined,
        owner_id: form.owner_id && form.owner_id !== "__unassigned__" ? Number(form.owner_id) : undefined,
        priority: form.priority,
        frequency: form.frequency,
        start_date: form.start_date || undefined,
        due_date: form.due_date || undefined,
        subtasks,
      })
      toast.success("Assignment created successfully")
      onCreated(created.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create an assignment</DialogTitle>
          <DialogDescription>
            Choose a predefined CA service template or create a custom task and assign a Team Leader (TL).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>
                Client <span className="text-destructive">*</span>
              </Label>
              <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v || "" })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select client…" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                      {c.business_name ? ` (${c.business_name})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Service Template (Predefined)</Label>
              <Select value={form.template_id || "__custom__"} onValueChange={(v) => pickTemplate(v || "__custom__")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Custom task (no template)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__custom__">Custom task (no template)</SelectItem>
                  {templates.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name}
                      {t.category ? ` — ${t.category}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="task-title">
                Assignment Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="task-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. GSTR-3B Filing — November 2026"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-cat">Service Category</Label>
              <Input
                id="task-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="GST / ITR / Audit"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Instructions / Scope</Label>
            <Textarea
              id="task-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Period details, special instructions for TL…"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Assign to TL / Task Owner</Label>
              <Select
                value={form.owner_id || "__unassigned__"}
                onValueChange={(v) => setForm({ ...form, owner_id: v || "__unassigned__" })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select TL / Owner…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__unassigned__">Unassigned</SelectItem>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={String(emp.id)}>
                      {emp.name} ({emp.designation || "Junior"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v || "medium" })}>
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
                    {Object.entries(FREQUENCY_LABELS).map(([v, l]) => (
                      <SelectItem key={v} value={v}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-start">Service Period Start</Label>
              <Input
                id="task-start"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-due">Internal Target Date</Label>
              <Input
                id="task-due"
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              />
            </div>
          </div>

          {form.frequency !== "one-time" && (
            <Alert className="border-primary/25 bg-secondary/50">
              <RiRepeatLine className="size-4 text-primary" />
              <AlertTitle className="text-xs font-semibold">Recurring Schedule Active</AlertTitle>
              <AlertDescription className="text-xs">
                This assignment will automatically spawn its next{" "}
                <strong>{FREQUENCY_LABELS[form.frequency].toLowerCase()}</strong> compliance cycle upon completion.
              </AlertDescription>
            </Alert>
          )}

          {template ? (
            <div className="rounded-xl border bg-muted/40 p-3.5">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">
                Predefined Sub-tasks ({template.subtasks.length}) — auto-created on save:
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {template.subtasks.map((s) => (
                  <li key={s.id}>{s.title}</li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="task-subs">Sub-tasks (one per line)</Label>
              <Textarea
                id="task-subs"
                rows={4}
                value={customSubtasks}
                onChange={(e) => setCustomSubtasks(e.target.value)}
                placeholder={"Collect documents from client\nPrepare workings & reconciliation\nFile return & upload acknowledgment"}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !form.client_id || !form.title.trim()}>
              {busy && <Spinner className="size-4" />}
              {busy ? "Creating…" : "Create Task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
