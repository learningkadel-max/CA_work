import { useCallback, useEffect, useMemo, useState } from "react"
import type { LegacyColumnDef } from "@tanstack/react-table/legacy"
import { api } from "@/lib/api"
import { formatDateTime } from "@/lib/format"
import type { AuditLog } from "@/lib/types"
import { DataTable } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[] | null>(null)
  const [entityFilter, setEntityFilter] = useState("all")

  const load = useCallback(() => {
    api.get<AuditLog[]>("/api/audit-logs").then(setLogs).catch(() => setLogs([]))
  }, [])

  useEffect(load, [load])

  const entities = useMemo(() => {
    if (!logs) return ["all"]
    return ["all", ...Array.from(new Set(logs.map((l) => l.entity)))]
  }, [logs])

  const filtered = useMemo(() => {
    if (!logs) return []
    if (entityFilter === "all") return logs
    return logs.filter((l) => l.entity === entityFilter)
  }, [logs, entityFilter])

  const columns = useMemo<LegacyColumnDef<AuditLog, unknown>[]>(
    () => [
      {
        accessorKey: "created_at",
        header: "Timestamp",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {formatDateTime(row.original.created_at)}
          </span>
        ),
      },
      {
        accessorKey: "user_name",
        header: "Actor",
        cell: ({ row }) => <span className="font-medium">{row.original.user_name || "System"}</span>,
      },
      {
        accessorKey: "action",
        header: "Action",
        cell: ({ row }) => (
          <Badge variant="secondary" className="font-mono text-[11px]">
            {row.original.action}
          </Badge>
        ),
      },
      {
        accessorKey: "entity",
        header: "Entity",
        cell: ({ row }) => (
          <span className="text-sm capitalize">
            {row.original.entity}
            {row.original.entity_id ? ` #${row.original.entity_id}` : ""}
          </span>
        ),
      },
      {
        accessorKey: "detail",
        header: "Details",
        cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.detail || "—"}</span>,
      },
    ],
    []
  )

  return (
    <div>
      <PageHeader
        title="Audit Trail"
        subtitle="Immutable compliance log of logins, client onboarding, task assignments, uploads, and completions."
      />

      {!logs ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={15}
          searchPlaceholder="Filter by actor, action, entity, or detail…"
          toolbarExtra={
            <Select value={entityFilter} onValueChange={(v) => setEntityFilter(v || "all")}>
              <SelectTrigger size="sm" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {entities.map((ent) => (
                  <SelectItem key={ent} value={ent}>
                    {ent === "all" ? "All Entities" : ent}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
          emptyMessage="No audit log entries recorded yet."
        />
      )}
    </div>
  )
}
