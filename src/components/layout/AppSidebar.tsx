import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  RiArrowDownSLine,
  RiArrowUpDownLine,
  RiBarChartBoxLine,
  RiBookOpenLine,
  RiBuilding2Line,
  RiCalendarLine,
  RiDashboardLine,
  RiFileList3Line,
  RiFolderShield2Line,
  RiFolderUploadLine,
  RiHistoryLine,
  RiLockPasswordLine,
  RiLogoutBoxRLine,
  RiSettings3Line,
  RiShieldCheckLine,
  RiSparklingLine,
  RiTaskLine,
  RiTeamLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { getInitials } from "@/lib/format"
import type { Client, DocumentRequest, Task } from "@/lib/types"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Kbd } from "@/components/ui/kbd"
import { Progress } from "@/components/ui/progress"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

interface NavItem {
  to: string
  label: string
  icon: typeof RiDashboardLine
  badge?: number
}

interface AppSidebarProps {
  onOpenChangePassword: () => void
  onOpenExplore: () => void
}

export function AppSidebar({ onOpenChangePassword, onOpenExplore }: AppSidebarProps) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { isMobile, setOpenMobile } = useSidebar()

  const [counts, setCounts] = useState({
    openTasks: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingRequests: 0,
    clients: 0,
  })

  useEffect(() => {
    if (!user) return
    let cancelled = false
    Promise.all([
      api.get<Task[]>("/api/tasks").catch(() => []),
      api.get<DocumentRequest[]>("/api/document-requests").catch(() => []),
      user.role !== "client" ? api.get<Client[]>("/api/clients").catch(() => []) : Promise.resolve([]),
    ]).then(([tasks, requests, clients]) => {
      if (cancelled) return
      const completedTasks = tasks.filter((t) => t.status === "completed").length
      setCounts({
        openTasks: tasks.filter((t) => t.status !== "completed").length,
        totalTasks: tasks.length,
        completedTasks,
        pendingRequests: requests.filter((r) => r.status === "pending").length,
        clients: clients.length,
      })
    })
    return () => {
      cancelled = true
    }
  }, [user, location.pathname])

  if (!user) return null

  const coreItems: NavItem[] = [
    { to: "/", label: "Dashboard", icon: RiDashboardLine },
    {
      to: "/tasks",
      label: user.role === "client" ? "My Work Status" : "Work Management",
      icon: RiTaskLine,
      badge: counts.openTasks,
    },
    { to: "/calendar", label: "Compliance Calendar", icon: RiCalendarLine },
  ]

  const crmItems: NavItem[] = [
    ...(user.role !== "client"
      ? [{ to: "/clients", label: "Client Directory", icon: RiBuilding2Line, badge: counts.clients }]
      : []),
    {
      to: "/requests",
      label: user.role === "client" ? "Documents to Provide" : "Client Requests",
      icon: RiFolderUploadLine,
      badge: counts.pendingRequests,
    },
    {
      to: "/documents",
      label: user.role === "client" ? "Deliverables" : "Document Vault",
      icon: RiFolderShield2Line,
    },
  ]

  const governanceItems: NavItem[] = [
    ...(user.role !== "client" ? [{ to: "/reports", label: "Reports & SLA", icon: RiBarChartBoxLine }] : []),
    ...(user.role === "admin"
      ? [
          { to: "/employees", label: "Team & Roles", icon: RiTeamLine },
          { to: "/templates", label: "Task Templates", icon: RiFileList3Line },
          { to: "/settings", label: "Practice Settings", icon: RiSettings3Line },
          { to: "/audit-logs", label: "Audit Trail", icon: RiHistoryLine },
        ]
      : []),
  ]

  const sections = [
    { key: "core", title: "Core Workspace", items: coreItems },
    { key: "crm", title: user.role === "client" ? "Client Portal" : "CRM & Document Vault", items: crmItems },
    ...(governanceItems.length > 0 ? [{ key: "gov", title: "Practice Governance", items: governanceItems }] : []),
  ]

  const isActivePath = (to: string) => {
    if (to === "/") return location.pathname === "/"
    return location.pathname === to || location.pathname.startsWith(`${to}/`)
  }

  const handleNavClick = () => {
    if (isMobile) setOpenMobile(false)
  }

  const completionPct =
    counts.totalTasks > 0 ? Math.round((counts.completedTasks / counts.totalTasks) * 100) : 0

  return (
    <Sidebar collapsible="icon" variant="sidebar" className="border-r border-sidebar-border/80">
      <SidebarHeader className="border-b border-sidebar-border/70 px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="CAWork Practice OS"
              render={<Link to="/" onClick={handleNavClick} />}
              className="hover:bg-sidebar-accent/70"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold tracking-tight text-primary-foreground shadow-xs">
                cw
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-heading font-semibold tracking-tight">CAWork OS</span>
                <span className="truncate text-[11px] text-muted-foreground">CA Practice CRM & DMS</span>
              </div>
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold">
                FY27
              </Badge>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-1 py-2">
        {sections.map((section, idx) => (
          <div key={section.key}>
            {idx > 0 && <SidebarSeparator className="my-1.5" />}
            <Collapsible defaultOpen className="group/collapsible">
              <SidebarGroup className="py-1">
                <SidebarGroupLabel
                  render={
                    <CollapsibleTrigger className="flex w-full items-center justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground" />
                  }
                >
                  <span>{section.title}</span>
                  <RiArrowDownSLine className="size-3.5 shrink-0 transition-transform duration-200 group-data-closed/collapsible:-rotate-90" />
                </SidebarGroupLabel>
                <CollapsibleContent className="group-data-[collapsible=icon]:block!">
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {section.items.map((item) => {
                        const Icon = item.icon
                        const active = isActivePath(item.to)
                        return (
                          <SidebarMenuItem key={item.to}>
                            <SidebarMenuButton
                              isActive={active}
                              tooltip={item.label}
                              onClick={handleNavClick}
                              render={<Link to={item.to} />}
                              className={cn(
                                "transition-colors",
                                active &&
                                  "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--primary)]"
                              )}
                            >
                              <Icon className={cn("size-4 shrink-0", active && "text-primary")} />
                              <span className="truncate">{item.label}</span>
                            </SidebarMenuButton>
                            {item.badge !== undefined && item.badge > 0 && (
                              <SidebarMenuBadge className="rounded-md bg-primary/10 px-1.5 text-[11px] font-semibold text-primary tabular-nums">
                                {item.badge}
                              </SidebarMenuBadge>
                            )}
                          </SidebarMenuItem>
                        )
                      })}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          </div>
        ))}

        <div className="mt-auto px-2 pt-3 group-data-[collapsible=icon]:hidden">
          <Card className="border-primary/20 bg-linear-to-br from-secondary/80 via-card to-card py-0 shadow-none">
            <CardContent className="space-y-2.5 p-3">
              <Item size="xs" className="p-0">
                <ItemMedia variant="icon" className="size-7 rounded-md bg-primary/12 text-primary">
                  <RiShieldCheckLine className="size-4" />
                </ItemMedia>
                <ItemContent className="gap-0">
                  <ItemTitle className="text-xs font-semibold">
                    {user.role === "client" ? "Engagement Progress" : "Practice Completion"}
                  </ItemTitle>
                  <ItemDescription className="text-[11px]">
                    {counts.completedTasks} of {counts.totalTasks} engagements closed
                  </ItemDescription>
                </ItemContent>
              </Item>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Completion rate</span>
                  <span className="font-semibold text-foreground tabular-nums">{completionPct}%</span>
                </div>
                <Progress value={completionPct} className="w-full" />
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <Button
                  size="xs"
                  variant="secondary"
                  className="h-7 flex-1 justify-center gap-1.5 text-[11px]"
                  onClick={onOpenExplore}
                >
                  <RiSparklingLine className="size-3.5 text-primary" />
                  Workflow Guide
                </Button>
                <Kbd title="Toggle sidebar (Ctrl/Cmd+B)">⌘B</Kbd>
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/70 p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    tooltip={`${user.name} (${user.role})`}
                    className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                  />
                }
              >
                <Avatar size="sm" className="rounded-lg">
                  <AvatarFallback className="rounded-lg bg-primary/15 text-xs font-semibold text-primary">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-xs leading-tight">
                  <span className="truncate font-semibold text-foreground">{user.name}</span>
                  <span className="truncate text-[11px] text-muted-foreground capitalize">
                    {user.designation ? `${user.designation} · ${user.role}` : user.role}
                  </span>
                </div>
                <RiArrowUpDownLine className="ml-auto size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="end" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.name}</p>
                      <p className="truncate text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={onOpenExplore}>
                    <RiBookOpenLine className="size-4" />
                    CA Practice Workflow Guide
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onOpenChangePassword}>
                    <RiLockPasswordLine className="size-4" />
                    Change Password
                  </DropdownMenuItem>
                  {user.role === "admin" && (
                    <DropdownMenuItem onClick={() => navigate("/settings")}>
                      <RiSettings3Line className="size-4" />
                      Practice Settings
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => {
                    logout()
                    navigate("/login")
                  }}
                >
                  <RiLogoutBoxRLine className="size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
