import { useState } from "react"
import { Link } from "react-router-dom"
import {
  RiComputerLine,
  RiDownload2Line,
  RiHistoryLine,
  RiMoonLine,
  RiRefreshLine,
  RiShieldCheckLine,
  RiSunLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { useTheme } from "@/components/theme-provider"
import { PageHeader } from "@/components/common/PageHeader"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"

const PREF_KEY = "cwt_prefs"

interface Prefs {
  emailPreviews: boolean
  deadlineReminders: boolean
  reminderLeadDays: number
}

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREF_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Prefs>
      return {
        emailPreviews: parsed.emailPreviews ?? true,
        deadlineReminders: parsed.deadlineReminders ?? true,
        reminderLeadDays: parsed.reminderLeadDays ?? 5,
      }
    }
  } catch {
    // ignore
  }
  return { emailPreviews: true, deadlineReminders: true, reminderLeadDays: 5 }
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const [exporting, setExporting] = useState(false)
  const [resetting, setResetting] = useState(false)

  const updatePref = <K extends keyof Prefs>(key: K, val: Prefs[K], notify = true) => {
    const next = { ...prefs, [key]: val }
    setPrefs(next)
    localStorage.setItem(PREF_KEY, JSON.stringify(next))
    if (notify) toast.success("Workspace preference saved")
  }

  const exportBackup = async () => {
    setExporting(true)
    try {
      const [clients, employees, templates, tasks] = await Promise.all([
        api.get("/api/clients"),
        api.get("/api/employees"),
        api.get("/api/templates"),
        api.get("/api/tasks"),
      ])
      const payload = {
        exportedAt: new Date().toISOString(),
        clients,
        employees,
        templates,
        tasks,
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `cawork-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success("Workspace JSON export downloaded")
    } catch {
      toast.error("Failed to export workspace data")
    } finally {
      setExporting(false)
    }
  }

  const handleResetDemo = async () => {
    setResetting(true)
    try {
      await api.post("/api/admin/reset-demo")
      toast.success("Sample CA practice data restored cleanly")
    } catch {
      toast.error("Failed to reset demo data")
    } finally {
      setResetting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Your workspace, your way."
        subtitle="Configure workspace preferences, appearance theme, reminder lead windows, backups, and governance controls."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Workspace &amp; Notification Preferences</CardTitle>
            <CardDescription>Control firm-wide UI behavior, reminder windows, and appearance</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border p-3.5">
              <div>
                <div className="text-sm font-medium">Onboarding email credential summary</div>
                <div className="text-xs text-muted-foreground">
                  Show welcome email preview &amp; temporary credentials card immediately after onboarding a client.
                </div>
              </div>
              <Switch checked={prefs.emailPreviews} onCheckedChange={(v) => updatePref("emailPreviews", v)} />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border p-3.5">
              <div>
                <div className="text-sm font-medium">Statutory deadline alerts</div>
                <div className="text-xs text-muted-foreground">
                  Highlight overdue &amp; approaching filing dates across Dashboards, Tasks, and Calendar.
                </div>
              </div>
              <Switch
                checked={prefs.deadlineReminders}
                onCheckedChange={(v) => updatePref("deadlineReminders", v)}
              />
            </div>

            <div className="space-y-3 rounded-xl border p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Reminder lead window</div>
                  <div className="text-xs text-muted-foreground">
                    Surface upcoming due-date warnings ahead of statutory deadlines
                  </div>
                </div>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {prefs.reminderLeadDays} days
                </Badge>
              </div>
              <Slider
                min={1}
                max={14}
                step={1}
                value={[prefs.reminderLeadDays]}
                onValueChange={(vals) => {
                  const arr = Array.isArray(vals) ? vals : [vals]
                  updatePref("reminderLeadDays", Number(arr[0] ?? 5), false)
                }}
              />
            </div>

            <div className="space-y-2.5 rounded-xl border p-3.5">
              <div className="text-sm font-medium">Theme appearance</div>
              <RadioGroup
                value={theme}
                onValueChange={(v) => setTheme(v as "light" | "dark" | "system")}
                className="grid grid-cols-3 gap-2.5"
              >
                <FieldLabel className="cursor-pointer justify-center rounded-lg border p-2.5 hover:bg-muted/40">
                  <Field orientation="horizontal" className="items-center justify-center gap-2">
                    <RadioGroupItem value="light" />
                    <RiSunLine className="size-4" />
                    <span className="text-xs font-medium">Light</span>
                  </Field>
                </FieldLabel>
                <FieldLabel className="cursor-pointer justify-center rounded-lg border p-2.5 hover:bg-muted/40">
                  <Field orientation="horizontal" className="items-center justify-center gap-2">
                    <RadioGroupItem value="dark" />
                    <RiMoonLine className="size-4" />
                    <span className="text-xs font-medium">Dark</span>
                  </Field>
                </FieldLabel>
                <FieldLabel className="cursor-pointer justify-center rounded-lg border p-2.5 hover:bg-muted/40">
                  <Field orientation="horizontal" className="items-center justify-center gap-2">
                    <RadioGroupItem value="system" />
                    <RiComputerLine className="size-4" />
                    <span className="text-xs font-medium">System</span>
                  </Field>
                </FieldLabel>
              </RadioGroup>
              <FieldDescription className="text-xs">
                Switch between light studio surfaces, dark mode, or OS system setting.
              </FieldDescription>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Data Export &amp; Sample Practice Reset</CardTitle>
              <CardDescription>Download live JSON backups or restore clean realistic CA sample records</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <Button size="sm" variant="outline" disabled={exporting} onClick={exportBackup}>
                {exporting ? <Spinner className="size-4" /> : <RiDownload2Line className="size-4" />}
                {exporting ? "Exporting…" : "Export workspace JSON"}
              </Button>

              <AlertDialog>
                <AlertDialogTrigger render={<Button size="sm" variant="outline" disabled={resetting} />}>
                  {resetting ? <Spinner className="size-4" /> : <RiRefreshLine className="size-4" />}
                  {resetting ? "Resetting…" : "Reset Sample Data"}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Reset sample CA practice data?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This restores the 6 sample CA clients, 5 team members, 9 realistic tasks across all workflow
                      stages, sample documents, and notifications. Any manual test changes will be replaced.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleResetDemo}>Restore Sample Data</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <RiShieldCheckLine className="size-4 text-primary" />
                  Enforced Governance Rules
                </CardTitle>
                <CardDescription>Active server-side controls across all 3 portals</CardDescription>
              </div>
              <Button size="xs" variant="outline" render={<Link to="/audit-logs" />}>
                <RiHistoryLine className="size-3.5" />
                Audit Logs
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              <Accordion defaultValue={["proof"]} className="w-full">
                <AccordionItem value="proof">
                  <AccordionTrigger className="text-xs font-medium">
                    <span className="flex flex-1 items-center justify-between pr-2">
                      <span>Sub-task proof attachment gate</span>
                      <Badge variant="secondary">Enforced (400)</Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground">
                    Employees cannot mark delegated sub-tasks Completed without uploading working paper evidence via
                    multipart upload.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="review">
                  <AccordionTrigger className="text-xs font-medium">
                    <span className="flex flex-1 items-center justify-between pr-2">
                      <span>TL parent task release gate</span>
                      <Badge variant="secondary">Sub-tasks + Final Docs</Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground">
                    Team Leads must verify all sub-tasks are completed and attach signed final deliverables before a
                    task closes and spawns its next recurring interval.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="isolation">
                  <AccordionTrigger className="text-xs font-medium">
                    <span className="flex flex-1 items-center justify-between pr-2">
                      <span>Client portal RBAC isolation</span>
                      <Badge variant="secondary">Scoped Vault</Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground">
                    Clients can inspect live status, upload requested checklists, and download their own uploads &amp;
                    final deliverables—internal working proofs and internal notes stay staff-only.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
