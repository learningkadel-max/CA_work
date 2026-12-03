import { Fragment, useCallback, useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  RiBarChartBoxLine,
  RiBookOpenLine,
  RiBuilding2Line,
  RiCalendarLine,
  RiCheckDoubleLine,
  RiComputerLine,
  RiFileList3Line,
  RiFolderShield2Line,
  RiFolderUploadLine,
  RiLockPasswordLine,
  RiLogoutBoxRLine,
  RiMoonLine,
  RiNotification3Line,
  RiSearchLine,
  RiSettings3Line,
  RiSunLine,
  RiTaskLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatDateTime, getInitials } from "@/lib/format"
import type { AppNotification } from "@/lib/types"
import { useTheme } from "@/components/theme-provider"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface TopbarProps {
  onOpenCommand: () => void
  onOpenExplore: () => void
  onOpenChangePassword: () => void
}

const ROUTE_TITLES: Record<string, string> = {
  "": "Dashboard",
  tasks: "Work Management",
  calendar: "Compliance Calendar",
  clients: "Client Directory",
  requests: "Document Requests",
  documents: "Document Vault",
  reports: "Reports & SLA",
  employees: "Team & Roles",
  templates: "Task Templates",
  settings: "Practice Settings",
  "audit-logs": "Audit Trail",
}

export function Topbar({ onOpenCommand, onOpenExplore, onOpenChangePassword }: TopbarProps) {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<AppNotification[]>([])

  const loadNotifications = useCallback(() => {
    if (!user) return
    api
      .get<AppNotification[]>("/api/notifications")
      .then((rows) => setNotifications(Array.isArray(rows) ? rows : []))
      .catch(() => {})
  }, [user])

  useEffect(() => {
    loadNotifications()
    const interval = setInterval(loadNotifications, 30000)
    return () => clearInterval(interval)
  }, [loadNotifications])

  if (!user) return null

  const unreadCount = notifications.filter((n) => !n.read).length

  const markAllRead = async () => {
    await api.post("/api/notifications/read-all").catch(() => {})
    setNotifications((prev) => prev.map((n) => ({ ...n, read: 1 })))
  }

  const segments = location.pathname.split("/").filter(Boolean)
  const ThemeIcon = theme === "dark" ? RiMoonLine : theme === "light" ? RiSunLine : RiComputerLine

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-card/90 px-4 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Tooltip>
            <TooltipTrigger render={<SidebarTrigger className="-ml-1" />} />
            <TooltipContent side="bottom">Toggle sidebar (⌘B)</TooltipContent>
          </Tooltip>
          <Separator orientation="vertical" className="h-4" />

          <Breadcrumb className="hidden sm:block">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link to="/" />}>CAWork</BreadcrumbLink>
              </BreadcrumbItem>
              {segments.length === 0 ? (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Dashboard</BreadcrumbPage>
                  </BreadcrumbItem>
                </>
              ) : (
                segments.map((seg, i) => {
                  const path = "/" + segments.slice(0, i + 1).join("/")
                  const isLast = i === segments.length - 1
                  const label = ROUTE_TITLES[seg] || (Number.isFinite(Number(seg)) ? `CA-${1000 + Number(seg)}` : seg)
                  return (
                    <Fragment key={path}>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        {isLast ? (
                          <BreadcrumbPage>{label}</BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink render={<Link to={path} />}>{label}</BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                    </Fragment>
                  )
                })
              )}
            </BreadcrumbList>
          </Breadcrumb>

          <NavigationMenu className="ml-2 hidden xl:flex">
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger className="h-8 bg-transparent px-2.5 text-xs font-medium">
                  Operations
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="grid w-72 gap-1 p-1.5">
                    <NavigationMenuLink
                      render={<Link to="/tasks" />}
                      className="flex-row items-start gap-2.5 rounded-lg p-2"
                    >
                      <RiTaskLine className="mt-0.5 size-4 text-primary" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {user.role === "client" ? "My Work Status" : "Tasks & Sub-task Pipeline"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Track deliverables, proof locks, and TL reviews
                        </p>
                      </div>
                    </NavigationMenuLink>
                    <NavigationMenuLink
                      render={<Link to="/calendar" />}
                      className="flex-row items-start gap-2.5 rounded-lg p-2"
                    >
                      <RiCalendarLine className="mt-0.5 size-4 text-primary" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">Compliance Calendar</p>
                        <p className="text-[11px] text-muted-foreground">
                          Statutory due dates & recurring intervals
                        </p>
                      </div>
                    </NavigationMenuLink>
                    {user.role !== "client" && (
                      <NavigationMenuLink
                        render={<Link to="/reports" />}
                        className="flex-row items-start gap-2.5 rounded-lg p-2"
                      >
                        <RiBarChartBoxLine className="mt-0.5 size-4 text-primary" />
                        <div>
                          <p className="text-xs font-semibold text-foreground">Reports & SLA Analytics</p>
                          <p className="text-[11px] text-muted-foreground">
                            Partner metrics & staff bandwidth utilization
                          </p>
                        </div>
                      </NavigationMenuLink>
                    )}
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <NavigationMenuTrigger className="h-8 bg-transparent px-2.5 text-xs font-medium">
                  CRM & Vault
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="grid w-72 gap-1 p-1.5">
                    {user.role !== "client" && (
                      <NavigationMenuLink
                        render={<Link to="/clients" />}
                        className="flex-row items-start gap-2.5 rounded-lg p-2"
                      >
                        <RiBuilding2Line className="mt-0.5 size-4 text-primary" />
                        <div>
                          <p className="text-xs font-semibold text-foreground">Client Directory</p>
                          <p className="text-[11px] text-muted-foreground">
                            PAN/GSTIN profiles & onboarding emails
                          </p>
                        </div>
                      </NavigationMenuLink>
                    )}
                    <NavigationMenuLink
                      render={<Link to="/requests" />}
                      className="flex-row items-start gap-2.5 rounded-lg p-2"
                    >
                      <RiFolderUploadLine className="mt-0.5 size-4 text-primary" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {user.role === "client" ? "Documents to Provide" : "Client Requests"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Follow up & collect client checklists
                        </p>
                      </div>
                    </NavigationMenuLink>
                    <NavigationMenuLink
                      render={<Link to="/documents" />}
                      className="flex-row items-start gap-2.5 rounded-lg p-2"
                    >
                      <RiFolderShield2Line className="mt-0.5 size-4 text-primary" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">Document Vault</p>
                        <p className="text-[11px] text-muted-foreground">
                          Work proofs, client uploads & signed returns
                        </p>
                      </div>
                    </NavigationMenuLink>
                    {user.role === "admin" && (
                      <NavigationMenuLink
                        render={<Link to="/templates" />}
                        className="flex-row items-start gap-2.5 rounded-lg p-2"
                      >
                        <RiFileList3Line className="mt-0.5 size-4 text-primary" />
                        <div>
                          <p className="text-xs font-semibold text-foreground">Task Templates</p>
                          <p className="text-[11px] text-muted-foreground">
                            Standard SOP checklists & recurrence rules
                          </p>
                        </div>
                      </NavigationMenuLink>
                    )}
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <NavigationMenuLink
                  render={<Link to="/calendar" />}
                  className={cn(navigationMenuTriggerStyle(), "h-8 bg-transparent px-2.5 text-xs font-medium")}
                >
                  Due Dates
                </NavigationMenuLink>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenCommand}
            className="hidden h-8 w-52 justify-between bg-background/70 px-2.5 text-xs font-normal text-muted-foreground hover:bg-muted/60 md:inline-flex"
          >
            <span className="flex items-center gap-1.5">
              <RiSearchLine className="size-3.5" />
              Search practice…
            </span>
            <KbdGroup>
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </KbdGroup>
          </Button>
          <Button variant="outline" size="icon-sm" onClick={onOpenCommand} className="md:hidden" aria-label="Search">
            <RiSearchLine className="size-4" />
          </Button>

          <ButtonGroup>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button variant="outline" size="sm" onClick={onOpenExplore} className="hidden gap-1.5 sm:inline-flex">
                    <RiBookOpenLine className="size-3.5 text-primary" />
                    <span className="text-xs">Workflow Guide</span>
                  </Button>
                }
              />
              <TooltipContent side="bottom">Open 6-stage CA governance guide</TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <DropdownMenuTrigger
                      render={
                        <Button variant="outline" size="icon-sm" aria-label="Switch theme">
                          <ThemeIcon className="size-4" />
                        </Button>
                      }
                    />
                  }
                />
                <TooltipContent side="bottom">Appearance theme</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Theme</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as "light" | "dark" | "system")}>
                  <DropdownMenuRadioItem value="light">
                    <RiSunLine className="size-4" /> Light
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">
                    <RiMoonLine className="size-4" /> Dark
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="system">
                    <RiComputerLine className="size-4" /> System
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => {
                      loadNotifications()
                      setNotifOpen(true)
                    }}
                    className="relative"
                    aria-label="Notifications"
                  >
                    <RiNotification3Line className="size-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </Button>
                }
              />
              <TooltipContent side="bottom">
                {unreadCount > 0 ? `${unreadCount} unread updates` : "Notifications"}
              </TooltipContent>
            </Tooltip>
          </ButtonGroup>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="sm" className="h-8 gap-2 px-1.5">
                  <Avatar size="sm" className="rounded-lg">
                    <AvatarFallback className="rounded-lg bg-primary/15 text-[11px] font-semibold text-primary">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-28 truncate text-xs font-medium lg:inline">{user.name}</span>
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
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
        </div>
      </header>

      <Sheet open={notifOpen} onOpenChange={setNotifOpen}>
        <SheetContent side="right" className="w-full p-0 sm:max-w-md">
          <SheetHeader className="border-b px-5 py-4">
            <div className="flex items-center justify-between gap-2 pr-6">
              <div>
                <SheetTitle className="flex items-center gap-2 font-heading">
                  Activity Notifications
                  {unreadCount > 0 && <Badge>{unreadCount} new</Badge>}
                </SheetTitle>
                <SheetDescription>Real-time alerts across tasks, document uploads, and TL reviews.</SheetDescription>
              </div>
              {unreadCount > 0 && (
                <Button size="xs" variant="outline" onClick={markAllRead}>
                  <RiCheckDoubleLine className="size-3.5" />
                  Mark read
                </Button>
              )}
            </div>
          </SheetHeader>

          <ScrollArea className="h-[calc(100vh-5.5rem)] p-4">
            {notifications.length === 0 ? (
              <Empty className="my-12 border bg-muted/20 py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <RiNotification3Line className="size-5 text-muted-foreground" />
                  </EmptyMedia>
                  <EmptyTitle>All caught up</EmptyTitle>
                  <EmptyDescription>
                    Notifications will appear here when tasks are assigned, documents are requested, or proofs are submitted.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-2">
                {notifications.map((n) => (
                  <Item
                    key={n.id}
                    variant={n.read ? "outline" : "muted"}
                    size="sm"
                    className={cn(
                      "cursor-pointer transition-colors hover:border-primary/40",
                      !n.read && "border-primary/25 bg-secondary/45"
                    )}
                    onClick={() => {
                      if (n.link) {
                        setNotifOpen(false)
                        navigate(n.link)
                      }
                    }}
                  >
                    <ItemMedia variant="icon" className={cn(!n.read && "bg-primary/12 text-primary")}>
                      <RiNotification3Line className="size-4" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="line-clamp-none text-xs leading-snug font-medium text-foreground">
                        {n.message}
                      </ItemTitle>
                      <ItemDescription className="text-[11px]">{formatDateTime(n.created_at)}</ItemDescription>
                    </ItemContent>
                    {!n.read && (
                      <ItemActions>
                        <Badge className="h-4 px-1.5 text-[10px]">New</Badge>
                      </ItemActions>
                    )}
                  </Item>
                ))}
              </ItemGroup>
            )}
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  )
}
