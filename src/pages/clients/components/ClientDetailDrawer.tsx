import { useState } from "react"
import { Link } from "react-router-dom"
import { RiBuilding2Line, RiMailOpenLine } from "@remixicon/react"
import { formatDate } from "@/lib/format"
import type { Client } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"

export function ClientDetailDrawer({
  client,
  onClose,
  onToggleActive,
  onEdit,
}: {
  client: Client | null
  onClose: () => void
  onToggleActive: (c: Client) => void
  onEdit: (c: Client) => void
}) {
  const [previewEmail, setPreviewEmail] = useState(false)

  return (
    <>
      <Sheet open={!!client} onOpenChange={(v) => !v && onClose()}>
        <SheetContent>
          {client && (
            <>
              <SheetHeader className="border-b pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <RiBuilding2Line className="size-4" />
                  </div>
                  <div>
                    <SheetTitle>{client.name}</SheetTitle>
                    <SheetDescription>{client.business_name || "Client Profile"}</SheetDescription>
                  </div>
                </div>
              </SheetHeader>
              <div className="space-y-5 p-4 text-sm">
                <div className="flex items-center justify-between rounded-xl border bg-muted/30 p-3">
                  <div>
                    <div className="font-medium">Portal Active</div>
                    <div className="text-xs text-muted-foreground">Allow client sign-in and task creation</div>
                  </div>
                  <Switch checked={!!client.active} onCheckedChange={() => onToggleActive(client)} />
                </div>

                <dl className="space-y-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">Contact Person</dt>
                    <dd className="font-medium">{client.contact_person || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Email (Portal Login)</dt>
                    <dd className="font-medium">{client.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Phone</dt>
                    <dd>{client.phone || "—"}</dd>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">PAN</dt>
                      <dd className="font-mono">{client.pan || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">GSTIN</dt>
                      <dd className="font-mono">{client.gstin || "—"}</dd>
                    </div>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Engagement Type</dt>
                    <dd>{client.engagement_type || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Address</dt>
                    <dd className="text-muted-foreground">{client.address || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Onboarded On</dt>
                    <dd className="tabular-nums">{formatDate(client.created_at)}</dd>
                  </div>
                </dl>

                <Button variant="outline" size="sm" className="w-full" onClick={() => setPreviewEmail(true)}>
                  <RiMailOpenLine className="size-4 text-primary" />
                  Preview Onboarding Welcome Email
                </Button>

                <div className="flex gap-2 border-t pt-4">
                  <Button variant="outline" className="flex-1" onClick={() => onEdit(client)}>
                    Edit Profile
                  </Button>
                  <Button className="flex-1" render={<Link to={`/tasks?create=1&clientId=${client.id}`} />}>
                    Assign Task
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={previewEmail} onOpenChange={setPreviewEmail}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Welcome Email Preview</DialogTitle>
            <DialogDescription>Automatically sent to {client?.email} when onboarded.</DialogDescription>
          </DialogHeader>
          {client && (
            <div className="space-y-3 rounded-xl border bg-muted/30 p-4 text-sm">
              <div className="border-b pb-2 text-xs text-muted-foreground">
                <div>
                  <strong>To:</strong> {client.email}
                </div>
                <div>
                  <strong>Subject:</strong> Welcome to CAWork — Your Client Portal Access
                </div>
              </div>
              <p>Dear {client.contact_person || client.name},</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Thank you for onboarding with us. Your secure client portal has been created so you can view real-time
                status on all assignments, upload requested documents, and download completed deliverables.
              </p>
              <div className="rounded-lg border bg-card p-3 font-mono text-xs">
                <div>Portal: {window.location.origin}</div>
                <div>Login Email: {client.email}</div>
                <div>Initial Password: (auto-generated on onboarding)</div>
              </div>
              <p className="text-xs text-muted-foreground">Warm regards, Partner &amp; Practice Team</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
