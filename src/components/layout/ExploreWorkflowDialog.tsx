import { Link } from "react-router-dom"
import {
  RiArrowRightLine,
  RiCheckboxCircleLine,
  RiFolderUploadLine,
  RiLock2Line,
  RiMailSendLine,
  RiRepeatLine,
  RiShieldCheckLine,
  RiTeamLine,
} from "@remixicon/react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const WORKFLOW_STAGES = [
  {
    id: "onboarding",
    title: "1. Client Onboarding & Automated Welcome Mail",
    role: "Admin / Staff",
    icon: RiMailSendLine,
    summary:
      "When a CA firm creates a client profile with business details (PAN, GSTIN, engagement type), the platform provisions an isolated Client Portal login and dispatches a welcome email with credentials automatically.",
    control: "Recorded in audit trail with client-scoped access control.",
  },
  {
    id: "delegation",
    title: "2. Predefined Templates & TL Sub-task Delegation",
    role: "Partner / Team Lead",
    icon: RiTeamLine,
    summary:
      "Create engagements from built-in CA templates (GST GSTR-3B/1, TDS 24Q/26Q, Income Tax Audit, ROC AOC-4/MGT-7) or custom definitions. Team Leads break work into granular sub-tasks and delegate them to Junior Articles/Executives.",
    control: "Clear TL ownership with real-time bandwidth visibility.",
  },
  {
    id: "requests",
    title: "3. Client Document Checklist & Real-time Upload",
    role: "Staff ↔ Client",
    icon: RiFolderUploadLine,
    summary:
      "If source records (purchase register, bank statements, Form 16A) are pending from the client, employees raise a structured checklist. The task shifts automatically to 'Pending from Client' until the client uploads files or staff rejects/requests clarification.",
    control: "Zero email chasing — uploads link directly to the task vault.",
  },
  {
    id: "proof",
    title: "4. Mandatory Proof Lock per Sub-task",
    role: "Junior / Assigned Employee",
    icon: RiLock2Line,
    summary:
      "No employee can mark a sub-task as Completed without attaching mandatory working papers or proof (computations, challans, screenshots). Once all sub-tasks are completed, the parent task automatically enters 'Under Review'.",
    control: "Hard server-side enforcement blocks empty closures.",
  },
  {
    id: "review",
    title: "5. TL Final Review & Signed Deliverable Release",
    role: "Team Lead / Partner",
    icon: RiShieldCheckLine,
    summary:
      "The Team Lead verifies sub-task proofs, attaches the signed final deliverables (filed acknowledgement, audit report, ROC challan) mandatorily, and marks the task Completed so clients can download deliverables anytime.",
    control: "Permanent versioned archive in Document Vault.",
  },
  {
    id: "recurrence",
    title: "6. Automated Recurring Interval Generation",
    role: "Auto-Scheduler",
    icon: RiRepeatLine,
    summary:
      "Tasks configured as Weekly, Monthly, Quarterly, or Yearly automatically advance and spawn the next compliance cycle upon completion—ensuring zero missed statutory deadlines across FY 2026–27.",
    control: "Manual 'Generate Next Period' override also supported.",
  },
]

export function ExploreWorkflowDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <RiCheckboxCircleLine className="size-5 text-primary" />
            CA Practice End-to-End Governance Workflow
          </DialogTitle>
          <DialogDescription>
            Standard operating pipeline from client onboarding to recurring compliance deliverables across Admin, Employee, and Client portals.
          </DialogDescription>
        </DialogHeader>

        <Alert className="border-primary/25 bg-secondary/45">
          <RiLock2Line className="size-4 text-primary" />
          <AlertTitle>Built-in Compliance Safeguards Active</AlertTitle>
          <AlertDescription>
            Both <strong>Sub-task Completion</strong> (proof upload required) and <strong>TL Task Closure</strong> (final deliverable documents required) are strictly enforced by the backend API.
          </AlertDescription>
        </Alert>

        <Accordion defaultValue={["onboarding"]} className="w-full rounded-xl border bg-card px-4">
          {WORKFLOW_STAGES.map((stage) => {
            const Icon = stage.icon
            return (
              <AccordionItem key={stage.id} value={stage.id}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex flex-1 items-center justify-between gap-3 pr-2 text-left">
                    <span className="flex items-center gap-2.5 font-medium">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </span>
                      {stage.title}
                    </span>
                    <Badge variant="outline" className="hidden text-[11px] sm:inline-flex">
                      {stage.role}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-2 pb-4 pl-9 text-muted-foreground">
                  <p className="leading-relaxed">{stage.summary}</p>
                  <p className="text-xs font-medium text-primary">Control: {stage.control}</p>
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              render={<Link to="/tasks" onClick={() => onOpenChange(false)} />}
            >
              Open Work Pipeline
              <RiArrowRightLine className="size-3.5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              render={<Link to="/requests" onClick={() => onOpenChange(false)} />}
            >
              View Client Requests
            </Button>
          </div>
          <Button size="sm" onClick={() => onOpenChange(false)}>
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
