import { useState } from "react"
import { z } from "zod"
import { RiFileCopyLine, RiMailSendLine } from "@remixicon/react"
import { api } from "@/lib/api"
import type { Client } from "@/lib/types"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

const clientSchema = z.object({
  name: z.string().trim().min(2, "Client name is required"),
  email: z.string().trim().email("Valid email address is required"),
  pan: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v.toUpperCase()), "PAN must be 10 characters (e.g. ABCDE1234F)"),
  gstin: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.length === 15, "GSTIN must be 15 characters"),
})

const ENGAGEMENTS = [
  "GST Compliance",
  "Income Tax",
  "Audit",
  "Bookkeeping",
  "Company Law / ROC",
  "Full Retainer",
  "Other",
]

const EMPTY_FORM = {
  name: "",
  business_name: "",
  contact_person: "",
  email: "",
  phone: "",
  address: "",
  pan: "",
  gstin: "",
  engagement_type: "",
}

export function ClientFormDialog({
  onClose,
  onSaved,
  editing,
}: {
  onClose: () => void
  onSaved: () => void
  editing: Client | null
}) {
  const [form, setForm] = useState(() =>
    editing
      ? {
          name: editing.name,
          business_name: editing.business_name || "",
          contact_person: editing.contact_person || "",
          email: editing.email,
          phone: editing.phone || "",
          address: editing.address || "",
          pan: editing.pan || "",
          gstin: editing.gstin || "",
          engagement_type: editing.engagement_type || "",
        }
      : EMPTY_FORM
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [onboarded, setOnboarded] = useState<{ tempPassword: string } | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const check = clientSchema.safeParse({
      name: form.name,
      email: form.email,
      pan: form.pan || undefined,
      gstin: form.gstin || undefined,
    })
    if (!check.success) {
      setError(check.error.issues[0]?.message || "Check client fields")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const payload = {
        ...form,
        pan: form.pan ? form.pan.toUpperCase() : "",
        gstin: form.gstin ? form.gstin.toUpperCase() : "",
      }
      if (editing) {
        await api.patch(`/api/clients/${editing.id}`, payload)
        toast.success("Client details updated")
        onSaved()
        onClose()
      } else {
        const res = await api.post<{ tempPassword: string }>("/api/clients", payload)
        setOnboarded({ tempPassword: res.tempPassword })
        toast.success("Client onboarded & welcome email sent")
        onSaved()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save client")
    } finally {
      setBusy(false)
    }
  }

  const copyCreds = () => {
    if (!onboarded) return
    navigator.clipboard.writeText(`Email: ${form.email}\nPassword: ${onboarded.tempPassword}`)
    toast.success("Login credentials copied")
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit Client — ${editing.name}` : "Welcome a new client"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Update tax identifiers, contact info, or engagement scope."
              : "Creates the client master record, provisions a client portal login, and sends a welcome email."}
          </DialogDescription>
        </DialogHeader>

        {onboarded ? (
          <div className="space-y-4">
            <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <RiMailSendLine className="size-4 text-emerald-600 dark:text-emerald-400" />
              <AlertTitle>Client Onboarded &amp; Welcome Email Sent</AlertTitle>
              <AlertDescription className="text-emerald-800 dark:text-emerald-300">
                Portal login instructions have been sent to <strong>{form.email}</strong>.
              </AlertDescription>
            </Alert>
            <div className="flex items-center justify-between rounded-xl border bg-muted/40 p-3.5 text-sm">
              <div className="space-y-0.5">
                <div className="text-xs text-muted-foreground">Temporary Portal Credentials</div>
                <div className="font-mono text-xs">
                  {form.email} · <span className="font-semibold text-foreground">{onboarded.tempPassword}</span>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={copyCreds}>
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
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="c-name">
                  Legal Entity / Client Name <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="c-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Acme Textiles Pvt Ltd"
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="c-biz">Trade / Business Name</FieldLabel>
                <Input
                  id="c-biz"
                  value={form.business_name}
                  onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="c-contact">Contact Person</FieldLabel>
                <Input
                  id="c-contact"
                  value={form.contact_person}
                  onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="c-email">
                  Email Address (Portal &amp; Welcome Mail) <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="c-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  disabled={!!editing}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="c-phone">Phone / Mobile</FieldLabel>
                <Input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </Field>
              <Field>
                <FieldLabel>Services / Engagement</FieldLabel>
                <Select
                  value={form.engagement_type || "__none__"}
                  onValueChange={(v) => setForm({ ...form, engagement_type: v === "__none__" ? "" : v || "" })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select engagement…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Not specified</SelectItem>
                    {ENGAGEMENTS.map((eng) => (
                      <SelectItem key={eng} value={eng}>
                        {eng}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="c-pan">PAN</FieldLabel>
                <Input
                  id="c-pan"
                  value={form.pan}
                  onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })}
                  placeholder="ABCDE1234F"
                  className="font-mono uppercase"
                  maxLength={10}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="c-gstin">GSTIN</FieldLabel>
                <Input
                  id="c-gstin"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                  placeholder="27ABCDE1234F1Z5"
                  className="font-mono uppercase"
                  maxLength={15}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="c-addr">Registered Address</FieldLabel>
              <Textarea
                id="c-addr"
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !form.name.trim() || !form.email.trim()}>
                {busy && <Spinner className="size-4" />}
                {busy ? "Saving…" : editing ? "Save Changes" : "Onboard Client & Send Welcome Mail"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
