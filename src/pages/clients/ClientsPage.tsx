import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import type { LegacyColumnDef } from "@tanstack/react-table/legacy"
import {
  RiAddLine,
  RiArrowRightLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiEditLine,
  RiExternalLinkLine,
  RiLayoutGridLine,
  RiSearchLine,
  RiTableLine,
  RiUserAddLine,
} from "@remixicon/react"
import { api } from "@/lib/api"
import { getInitials } from "@/lib/format"
import type { Client } from "@/lib/types"
import { DataTable } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
} from "@/components/ui/context-menu"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toast } from "sonner"
import { ClientDetailDrawer } from "./components/ClientDetailDrawer"
import { ClientFormDialog } from "./components/ClientFormDialog"

const AVATAR_TONES = [
  "bg-secondary text-secondary-foreground",
  "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  "bg-rose-500/12 text-rose-700 dark:text-rose-300",
]

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[] | null>(null)
  const [view, setView] = useState<"cards" | "table">("cards")
  const [search, setSearch] = useState("")
  const [showDialog, setShowDialog] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)
  const [selected, setSelected] = useState<Client | null>(null)

  const load = useCallback(() => {
    api.get<Client[]>("/api/clients").then(setClients).catch(() => setClients([]))
  }, [])

  useEffect(load, [load])

  const filteredClients = useMemo(() => {
    if (!clients) return []
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) =>
      [c.name, c.business_name, c.contact_person, c.email, c.pan, c.gstin, c.engagement_type]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    )
  }, [clients, search])

  const toggleActive = async (client: Client) => {
    try {
      await api.patch(`/api/clients/${client.id}`, { active: !client.active })
      toast.success(client.active ? `${client.name} marked inactive` : `${client.name} activated`)
      load()
      if (selected?.id === client.id) setSelected({ ...client, active: client.active ? 0 : 1 })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update client status")
    }
  }

  const columns = useMemo<LegacyColumnDef<Client, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Client / Business",
        cell: ({ row }) => {
          const c = row.original
          return (
            <div>
              <div className="font-medium text-foreground">{c.name}</div>
              {c.business_name && <div className="text-xs text-muted-foreground">{c.business_name}</div>}
            </div>
          )
        },
      },
      {
        accessorKey: "email",
        header: "Contact",
        cell: ({ row }) => {
          const c = row.original
          return (
            <div>
              <div className="text-sm">{c.contact_person || "—"}</div>
              <div className="text-xs text-muted-foreground">
                {c.email}
                {c.phone ? ` · ${c.phone}` : ""}
              </div>
            </div>
          )
        },
      },
      {
        id: "taxIds",
        header: "PAN / GSTIN",
        accessorFn: (r) => `${r.pan || ""} ${r.gstin || ""}`,
        cell: ({ row }) => {
          const c = row.original
          if (!c.pan && !c.gstin) return <span className="text-xs text-muted-foreground">—</span>
          return (
            <div className="space-y-0.5 font-mono text-xs">
              {c.pan && <div>PAN: {c.pan}</div>}
              {c.gstin && <div>GST: {c.gstin}</div>}
            </div>
          )
        },
      },
      {
        accessorKey: "engagement_type",
        header: "Engagement",
        cell: ({ row }) =>
          row.original.engagement_type ? (
            <Badge variant="secondary">{row.original.engagement_type}</Badge>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: "active",
        header: "Status",
        cell: ({ row }) =>
          row.original.active ? (
            <Badge
              variant="outline"
              className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <RiCheckboxCircleLine className="size-3" />
              Active
            </Badge>
          ) : (
            <Badge variant="secondary">Inactive</Badge>
          ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              <Button
                size="xs"
                variant="outline"
                onClick={() => {
                  setEditing(c)
                  setShowDialog(true)
                }}
              >
                <RiEditLine className="size-3.5" />
                Edit
              </Button>
              <Button size="xs" variant="ghost" render={<Link to={`/tasks?create=1&clientId=${c.id}`} />}>
                <RiAddLine className="size-3.5" />
                Task
              </Button>
            </div>
          )
        },
      },
    ],
    []
  )

  return (
    <div>
      <PageHeader
        title="Relationships, well managed."
        subtitle="Manage client entities, tax identifiers, and automatic welcome-mail portal onboarding."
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
              Onboard client
            </Button>
          </div>
        }
      />

      {!clients ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : view === "table" ? (
        <DataTable
          columns={columns}
          data={clients}
          searchPlaceholder="Search by name, business, email, PAN, GSTIN…"
          emptyMessage="No clients onboarded yet. Click Onboard client to create your first client portal."
          onRowClick={(c) => setSelected(c)}
          renderRowContextMenu={(c) => (
            <ContextMenuContent className="w-52">
              <ContextMenuGroup>
                <ContextMenuLabel>{c.name}</ContextMenuLabel>
              </ContextMenuGroup>
              <ContextMenuSeparator />
              <ContextMenuGroup>
                <ContextMenuItem onClick={() => setSelected(c)}>
                  <RiExternalLinkLine className="size-4" />
                  Inspect Client Portal
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => {
                    setEditing(c)
                    setShowDialog(true)
                  }}
                >
                  <RiEditLine className="size-4" />
                  Edit Profile
                </ContextMenuItem>
                <ContextMenuItem render={<Link to={`/tasks?create=1&clientId=${c.id}`} />}>
                  <RiAddLine className="size-4" />
                  Create Assignment
                </ContextMenuItem>
              </ContextMenuGroup>
            </ContextMenuContent>
          )}
        />
      ) : (
        <div className="space-y-4">
          <InputGroup className="max-w-sm bg-card">
            <InputGroupAddon>
              <RiSearchLine className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients by name, PAN, GSTIN…"
            />
            {search && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => setSearch("")}>
                  <RiCloseLine className="size-3.5" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          {filteredClients.length === 0 ? (
            <Empty className="border bg-card py-12">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <RiBuilding2Line className="size-5 text-muted-foreground" />
                </EmptyMedia>
                <EmptyTitle>No clients found</EmptyTitle>
                <EmptyDescription>
                  {search ? "No client records match your current search filter." : "Onboard your first client to get started."}
                </EmptyDescription>
              </EmptyHeader>
              {search && (
                <EmptyContent>
                  <Button size="sm" variant="outline" onClick={() => setSearch("")}>
                    Clear search
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredClients.map((c, idx) => (
                <Card
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className="cursor-pointer transition-all hover:border-primary/40 hover:shadow-md"
                >
                  <CardContent className="space-y-4 pt-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex size-10 shrink-0 items-center justify-center rounded-xl font-heading text-sm font-bold ${
                            AVATAR_TONES[idx % AVATAR_TONES.length]
                          }`}
                        >
                          {getInitials(c.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-foreground">{c.name}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {c.business_name || c.contact_person || c.email}
                          </div>
                        </div>
                      </div>
                      {c.active ? (
                        <Badge
                          variant="outline"
                          className="shrink-0 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="shrink-0">
                          Inactive
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div className="truncate">{c.email}</div>
                      {(c.pan || c.gstin) && (
                        <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                          {c.pan && <span>PAN: {c.pan}</span>}
                          {c.gstin && <span>GSTIN: {c.gstin}</span>}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.engagement_type && <Badge variant="secondary">{c.engagement_type}</Badge>}
                      <Badge variant="outline" className="tabular-nums">
                        {c.open_tasks ?? 0} open assignment(s)
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between border-t pt-3" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          setEditing(c)
                          setShowDialog(true)
                        }}
                      >
                        <RiEditLine className="size-3.5" />
                        Edit
                      </Button>
                      <Button size="xs" variant="outline" render={<Link to={`/tasks?filterClient=${c.id}`} />}>
                        View work
                        <RiArrowRightLine className="size-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <ClientDetailDrawer
        client={selected}
        onClose={() => setSelected(null)}
        onToggleActive={toggleActive}
        onEdit={(c) => {
          setEditing(c)
          setSelected(null)
          setShowDialog(true)
        }}
      />

      {showDialog && <ClientFormDialog onClose={() => setShowDialog(false)} onSaved={load} editing={editing} />}
    </div>
  )
}
