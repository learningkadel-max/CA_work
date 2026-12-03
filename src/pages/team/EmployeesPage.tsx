import { useCallback, useEffect, useMemo, useState } from "react"
import type { LegacyColumnDef } from "@tanstack/react-table/legacy"
import {
  RiEditLine,
  RiLayoutGridLine,
  RiShieldStarLine,
  RiTableLine,
  RiTeamLine,
  RiUserAddLine,
  RiUserLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { getInitials } from "@/lib/format"
import type { User } from "@/lib/types"
import { DataTable } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toast } from "sonner"
import { EmployeeFormDialog } from "./components/EmployeeFormDialog"

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<User[] | null>(null)
  const [view, setView] = useState<"cards" | "table">("cards")
  const [showDialog, setShowDialog] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)

  const load = useCallback(() => {
    api.get<User[]>("/api/employees").then(setEmployees).catch(() => setEmployees([]))
  }, [])
  useEffect(load, [load])

  const toggleActive = useCallback(
    async (e: User) => {
      try {
        await api.patch(`/api/employees/${e.id}`, { active: !e.active })
        toast.success(e.active ? `${e.name} deactivated` : `${e.name} activated`)
        load()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to update status")
      }
    },
    [load]
  )

  const columns = useMemo<LegacyColumnDef<User, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Employee",
        cell: ({ row }) => {
          const e = row.original
          return (
            <div className="flex items-center gap-2.5">
              <Avatar className="size-8">
                <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
                  {getInitials(e.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-medium text-foreground">{e.name}</div>
                <div className="text-xs text-muted-foreground">{e.email}</div>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => <span className="text-sm tabular-nums">{row.original.phone || "—"}</span>,
      },
      {
        accessorKey: "designation",
        header: "Designation",
        cell: ({ row }) => {
          const isTL = row.original.designation === "TL"
          return (
            <Badge
              variant="outline"
              className={
                isTL
                  ? "gap-1 border-primary/25 bg-secondary text-secondary-foreground"
                  : "gap-1 border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
              }
            >
              {isTL ? <RiShieldStarLine className="size-3" /> : <RiUserLine className="size-3" />}
              {row.original.designation || "Junior"}
            </Badge>
          )
        },
      },
      {
        id: "workload",
        header: "Open Workload",
        accessorFn: (r) => (r.open_tasks ?? 0) + (r.open_subtasks ?? 0),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {row.original.open_tasks ?? 0} tasks · {row.original.open_subtasks ?? 0} sub-tasks
          </span>
        ),
      },
      {
        accessorKey: "active",
        header: "Active",
        cell: ({ row }) => <Switch checked={!!row.original.active} onCheckedChange={() => toggleActive(row.original)} />,
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              setEditing(row.original)
              setShowDialog(true)
            }}
          >
            <RiEditLine className="size-3.5" />
            Edit
          </Button>
        ),
      },
    ],
    [toggleActive]
  )

  return (
    <div>
      <PageHeader
        title="The people behind the work."
        subtitle="Manage Team Leaders (TLs), Junior staff, and open assignment workloads."
        actions={
          <div className="flex items-center gap-2">
            <ToggleGroup
              variant="outline"
              size="sm"
              value={[view]}
              onValueChange={(vals) => {
                const next = vals[vals.length - 1]
                if (next === "cards" || next === "table") setView(next)
              }}
            >
              <ToggleGroupItem value="cards" aria-label="Cards view" className="gap-1">
                <RiLayoutGridLine className="size-3.5" />
                Cards
              </ToggleGroupItem>
              <ToggleGroupItem value="table" aria-label="Table view" className="gap-1">
                <RiTableLine className="size-3.5" />
                Table
              </ToggleGroupItem>
            </ToggleGroup>
            <Button
              size="sm"
              onClick={() => {
                setEditing(null)
                setShowDialog(true)
              }}
            >
              <RiUserAddLine className="size-4" />
              Add Employee
            </Button>
          </div>
        }
      />

      {!employees ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : view === "table" ? (
        <DataTable
          columns={columns}
          data={employees}
          searchPlaceholder="Search employees by name, email, designation…"
          emptyMessage="No employees added yet."
        />
      ) : employees.length === 0 ? (
        <Empty className="border bg-card py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RiTeamLine className="size-5 text-muted-foreground" />
            </EmptyMedia>
            <EmptyTitle>No employees added yet</EmptyTitle>
            <EmptyDescription>Add Team Leads and Junior Associates to assign practice work.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {employees.map((e) => {
            const isTL = e.designation === "TL"
            return (
              <Card key={e.id} className={e.active ? "" : "opacity-65"}>
                <CardContent className="space-y-4 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="size-10">
                        <AvatarFallback className="bg-secondary font-heading text-sm font-bold text-secondary-foreground">
                          {getInitials(e.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{e.name}</div>
                        <div className="truncate text-xs text-muted-foreground">{e.email}</div>
                      </div>
                    </div>
                    <Switch checked={!!e.active} onCheckedChange={() => toggleActive(e)} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        isTL
                          ? "gap-1 border-primary/25 bg-secondary text-secondary-foreground"
                          : "gap-1 border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                      }
                    >
                      {isTL ? <RiShieldStarLine className="size-3" /> : <RiUserLine className="size-3" />}
                      {e.designation || "Junior"}
                    </Badge>
                    <Badge variant="secondary" className="tabular-nums">
                      {e.open_tasks ?? 0} owned · {e.open_subtasks ?? 0} open sub-tasks
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                    <span className="tabular-nums">{e.phone || "No phone"}</span>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        setEditing(e)
                        setShowDialog(true)
                      }}
                    >
                      <RiEditLine className="size-3.5" />
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {showDialog && <EmployeeFormDialog onClose={() => setShowDialog(false)} onSaved={load} editing={editing} />}
    </div>
  )
}
