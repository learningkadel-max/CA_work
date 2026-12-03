import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  RiDashboardLine,
  RiTaskLine,
  RiBuilding2Line,
  RiTeamLine,
  RiFileList3Line,
  RiFolderUploadLine,
  RiFolderShield2Line,
  RiHistoryLine,
  RiCalendarLine,
  RiBarChartBoxLine,
  RiSettings3Line,
  RiArrowRightLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import type { Client, Task } from "@/lib/types"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<Task[]>([])
  const [clients, setClients] = useState<Client[]>([])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onOpenChange])

  useEffect(() => {
    if (!open || !user) return
    api.get<Task[]>("/api/tasks").then((rows) => setTasks(rows.slice(0, 12))).catch(() => {})
    if (user.role !== "client") {
      api.get<Client[]>("/api/clients").then((rows) => setClients(rows.slice(0, 10))).catch(() => {})
    }
  }, [open, user])

  if (!user) return null

  const go = (path: string) => {
    onOpenChange(false)
    navigate(path)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Quick Search" description="Search pages, tasks, and clients">
      <Command>
        <CommandInput placeholder="Search tasks, clients, or jump to a section…" />
        <CommandList>
          <CommandEmpty>No matching results found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            <CommandItem onSelect={() => go("/")}>
              <RiDashboardLine className="size-4" />
              <span>Dashboard</span>
            </CommandItem>
            <CommandItem onSelect={() => go("/tasks")}>
              <RiTaskLine className="size-4" />
              <span>{user.role === "client" ? "My Work Status" : "Tasks & Workflows"}</span>
            </CommandItem>
            <CommandItem onSelect={() => go("/requests")}>
              <RiFolderUploadLine className="size-4" />
              <span>{user.role === "client" ? "Documents to Provide" : "Document Requests"}</span>
            </CommandItem>
            <CommandItem onSelect={() => go("/documents")}>
              <RiFolderShield2Line className="size-4" />
              <span>{user.role === "client" ? "Deliverables" : "Documents"}</span>
            </CommandItem>
            <CommandItem onSelect={() => go("/calendar")}>
              <RiCalendarLine className="size-4" />
              <span>Compliance Calendar</span>
            </CommandItem>
            {user.role !== "client" && (
              <>
                <CommandItem onSelect={() => go("/clients")}>
                  <RiBuilding2Line className="size-4" />
                  <span>Clients</span>
                </CommandItem>
                <CommandItem onSelect={() => go("/reports")}>
                  <RiBarChartBoxLine className="size-4" />
                  <span>Reports</span>
                </CommandItem>
              </>
            )}
            {user.role === "admin" && (
              <>
                <CommandItem onSelect={() => go("/employees")}>
                  <RiTeamLine className="size-4" />
                  <span>Team</span>
                </CommandItem>
                <CommandItem onSelect={() => go("/templates")}>
                  <RiFileList3Line className="size-4" />
                  <span>Service Templates</span>
                </CommandItem>
                <CommandItem onSelect={() => go("/audit-logs")}>
                  <RiHistoryLine className="size-4" />
                  <span>Audit Trail</span>
                </CommandItem>
                <CommandItem onSelect={() => go("/settings")}>
                  <RiSettings3Line className="size-4" />
                  <span>Settings</span>
                </CommandItem>
              </>
            )}
          </CommandGroup>

          {tasks.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Recent Tasks">
                {tasks.map((t) => (
                  <CommandItem key={t.id} value={`${t.title} ${t.client_name || ""}`} onSelect={() => go(`/tasks/${t.id}`)}>
                    <RiArrowRightLine className="size-3.5 text-muted-foreground" />
                    <span className="truncate">{t.title}</span>
                    {t.client_name && (
                      <span className="ml-auto text-xs text-muted-foreground">{t.client_name}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}

          {clients.length > 0 && user.role !== "client" && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Clients">
                {clients.map((c) => (
                  <CommandItem
                    key={c.id}
                    value={`${c.name} ${c.business_name || ""} ${c.pan || ""} ${c.gstin || ""}`}
                    onSelect={() => go("/clients")}
                  >
                    <RiBuilding2Line className="size-3.5 text-muted-foreground" />
                    <span className="truncate">{c.name}</span>
                    {c.business_name && (
                      <span className="ml-auto text-xs text-muted-foreground">{c.business_name}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
