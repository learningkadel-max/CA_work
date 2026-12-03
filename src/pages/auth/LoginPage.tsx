import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { z } from "zod"
import {
  RiShieldCheckLine,
  RiTaskLine,
  RiFolderShield2Line,
  RiPulseLine,
  RiEyeLine,
  RiEyeOffLine,
  RiArrowRightLine,
} from "@remixicon/react"
import { useAuth } from "@/lib/auth"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})

const HIGHLIGHTS = [
  {
    icon: RiShieldCheckLine,
    title: "3 Isolated Portals",
    desc: "Dedicated workspaces for Partners/Admin, Team Leads & Juniors, and Clients.",
  },
  {
    icon: RiTaskLine,
    title: "Delegated Sub-tasks & Proof Gates",
    desc: "Mandatory completion evidence for every sub-task and TL final review release.",
  },
  {
    icon: RiFolderShield2Line,
    title: "Structured Document Exchange",
    desc: "Itemized client document requisitions, internal evidence vault & controlled deliverables.",
  },
  {
    icon: RiPulseLine,
    title: "Real-Time Client Visibility",
    desc: "Live compliance status tracking and automated Weekly, Monthly, Quarterly & Yearly cycles.",
  },
]

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    const parsed = loginSchema.safeParse({ email: loginEmail, password: loginPassword })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid credentials")
      return
    }
    setBusy(true)
    setError(null)
    try {
      await login(parsed.data.email, parsed.data.password)
      toast.success("Signed in successfully")
      navigate("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed")
    } finally {
      setBusy(false)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    await performLogin(email, password)
  }

  const quickDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    performLogin(demoEmail, demoPassword)
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-zinc-950 p-10 text-zinc-100 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,oklch(0.55_0.19_285_/_0.26),transparent_55%),radial-gradient(circle_at_bottom_right,oklch(0.55_0.15_165_/_0.14),transparent_50%)]" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary font-heading text-sm font-bold text-primary-foreground shadow-md">
            cw
          </div>
          <div>
            <div className="font-heading text-lg font-bold tracking-tight">CAWork</div>
            <div className="text-xs text-zinc-400">Practice Workspace · CRM · Tasks · Documents</div>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="space-y-3">
            <Badge variant="outline" className="border-primary/40 bg-primary/15 text-violet-200">
              Chartered Accountancy Practice Suite
            </Badge>
            <h1 className="font-heading text-3xl leading-tight font-bold tracking-tight text-white">
              Everything in its place. Clients, deadlines and documents.
            </h1>
            <p className="text-sm leading-relaxed text-zinc-400">
              From client onboarding with automated welcome emails to recurring compliance schedules, mandatory proof
              attachments, and real-time client visibility — one connected practice.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
                  <Icon className="mb-2 size-4 text-violet-300" />
                  <div className="text-sm font-medium text-white">{item.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-zinc-500">
          <span>Role-Based Access Control · Server-Side Isolation</span>
          <span>Audit Trail Enabled</span>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center bg-background p-6 sm:p-10">
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary font-heading text-xs font-bold text-primary-foreground">
            cw
          </div>
          <div>
            <div className="font-heading text-lg font-bold">CAWork</div>
            <div className="text-xs text-muted-foreground">Practice Workspace</div>
          </div>
        </div>

        <Card className="w-full max-w-md shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="font-heading text-xl font-semibold">Sign in to your portal</CardTitle>
            <CardDescription>
              Use your Admin, Employee (TL / Junior), or Client portal credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={submit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <FieldGroup className="gap-3.5">
                <Field>
                  <FieldLabel htmlFor="login-email">Email Address</FieldLabel>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="name@cafirm.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoFocus
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="login-password">Password</FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      id="login-password"
                      type={showPw ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        type="button"
                        size="icon-xs"
                        aria-label={showPw ? "Hide password" : "Show password"}
                        onClick={() => setShowPw((v) => !v)}
                      >
                        {showPw ? <RiEyeOffLine className="size-4" /> : <RiEyeLine className="size-4" />}
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
              </FieldGroup>
              <Button type="submit" size="lg" className="w-full gap-2" disabled={busy}>
                {busy && <Spinner className="size-4" />}
                <span>{busy ? "Signing in…" : "Sign In"}</span>
                {!busy && <RiArrowRightLine className="size-4" />}
              </Button>
            </form>

            <div className="rounded-xl border bg-muted/40 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Quick Demo Access</span>
                <span className="text-[11px] text-muted-foreground">1-click portal login</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => quickDemo("admin@cafirm.com", "admin123")}
                  className="text-xs"
                >
                  Admin / Partner
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => quickDemo("tl@cafirm.com", "employee123")}
                  className="text-xs"
                >
                  Team Leader (Priya)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => quickDemo("junior@cafirm.com", "employee123")}
                  className="text-xs"
                >
                  Junior Staff (Rahul)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => quickDemo("rohit@sharmaenterprises.in", "client123")}
                  className="text-xs"
                >
                  Client (Sharma Ent.)
                </Button>
              </div>
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
                Demo passwords: admin123 · employee123 · client123
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
