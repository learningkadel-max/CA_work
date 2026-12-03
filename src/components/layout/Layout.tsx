import { useState } from "react"
import { Link, Outlet } from "react-router-dom"
import { RiShieldCheckLine } from "@remixicon/react"
import { useAuth } from "@/lib/auth"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "./AppSidebar"
import { Topbar } from "./Topbar"
import { ChangePasswordDialog } from "./ChangePasswordDialog"
import { ExploreWorkflowDialog } from "./ExploreWorkflowDialog"
import { CommandPalette } from "@/components/common/CommandPalette"

export function Layout() {
  const { user } = useAuth()
  const [commandOpen, setCommandOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const [exploreOpen, setExploreOpen] = useState(false)

  return (
    <SidebarProvider>
      <AppSidebar onOpenChangePassword={() => setPwOpen(true)} onOpenExplore={() => setExploreOpen(true)} />
      <SidebarInset className="min-w-0 bg-background">
        <Topbar
          onOpenCommand={() => setCommandOpen(true)}
          onOpenExplore={() => setExploreOpen(true)}
          onOpenChangePassword={() => setPwOpen(true)}
        />
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1400px]">
            <Outlet />
          </div>
        </main>
        <footer className="border-t bg-card/80 px-4 py-3.5 text-xs text-muted-foreground sm:px-6">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex size-5 items-center justify-center rounded bg-primary font-heading text-[10px] font-bold text-primary-foreground">
                cw
              </span>
              <span className="font-medium text-foreground">CAWork Practice OS</span>
              <span>·</span>
              <span>FY 2026–27</span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link to="/tasks" className="hover:text-foreground">
                Work Management
              </Link>
              <Link to="/calendar" className="hover:text-foreground">
                Calendar
              </Link>
              {user?.role !== "client" && (
                <Link to="/reports" className="hover:text-foreground">
                  Reports
                </Link>
              )}
              <button type="button" onClick={() => setExploreOpen(true)} className="hover:text-foreground">
                Workflow Guide
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <RiShieldCheckLine className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>RBAC Active · Audit Trail · ⌘K Search</span>
            </div>
          </div>
        </footer>
      </SidebarInset>
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
      <ExploreWorkflowDialog open={exploreOpen} onOpenChange={setExploreOpen} />
    </SidebarProvider>
  )
}
