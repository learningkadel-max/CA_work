import { useState } from "react"
import { RiFileCopyLine } from "@remixicon/react"
import { api } from "@/lib/api"
import type { User } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

export function EmployeeFormDialog({
  onClose,
  onSaved,
  editing,
}: {
  onClose: () => void
  onSaved: () => void
  editing: User | null
}) {
  const [form, setForm] = useState(() =>
    editing
      ? {
          name: editing.name,
          email: editing.email,
          phone: editing.phone || "",
          designation: editing.designation || "Junior",
        }
      : { name: "", email: "", phone: "", designation: "Junior" }
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState<{ tempPassword: string } | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (editing) {
        await api.patch(`/api/employees/${editing.id}`, {
          name: form.name,
          phone: form.phone,
          designation: form.designation,
        })
        toast.success("Employee updated")
        onSaved()
        onClose()
      } else {
        const res = await api.post<{ tempPassword: string }>("/api/employees", form)
        setCreated({ tempPassword: res.tempPassword })
        toast.success("Employee added")
        onSaved()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save employee")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit — ${editing.name}` : "Add Team Member"}</DialogTitle>
          <DialogDescription>
            Team Leaders (TL) can own parent tasks and delegate sub-tasks to Junior staff.
          </DialogDescription>
        </DialogHeader>
        {created ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              Employee account provisioned. Share these credentials securely:
            </div>
            <div className="flex items-center justify-between rounded-xl border bg-muted/40 p-3">
              <div className="font-mono text-xs">
                <div>{form.email}</div>
                <div className="font-semibold text-foreground">{created.tempPassword}</div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(`Email: ${form.email}\nPassword: ${created.tempPassword}`)
                  toast.success("Credentials copied")
                }}
              >
                <RiFileCopyLine className="size-3.5" />
                Copy
              </Button>
            </div>
            <Button onClick={onClose} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="emp-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="emp-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-email">
                Email (login) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="emp-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                disabled={!!editing}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-phone">Phone</Label>
              <Input id="emp-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Designation</Label>
              <Select value={form.designation} onValueChange={(v) => setForm({ ...form, designation: v || "Junior" })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TL">Team Leader (TL) — owns tasks &amp; reviews</SelectItem>
                  <SelectItem value="Junior">Junior — executes delegated sub-tasks</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !form.name.trim() || !form.email.trim()}>
                {busy ? "Saving…" : editing ? "Save Changes" : "Add Employee"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
