import { useCallback, useEffect, useMemo, useState } from "react"
import type { LegacyColumnDef } from "@tanstack/react-table/legacy"
import { RiDownload2Line, RiFileTextLine } from "@remixicon/react"
import { api, downloadDocument } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatDateTime, formatFileSize, formatTaskCode } from "@/lib/format"
import type { VaultDocument } from "@/lib/types"
import { DataTable } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { DocumentKindBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TaskDetailDrawer } from "@/pages/tasks/components/TaskDetailDrawer"
import { toast } from "sonner"

export default function DocumentsPage() {
  const { user } = useAuth()
  const [docs, setDocs] = useState<VaultDocument[] | null>(null)
  const [kindFilter, setKindFilter] = useState("all")
  const [downloading, setDownloading] = useState<number | null>(null)
  const [drawerTaskId, setDrawerTaskId] = useState<number | null>(null)

  const load = useCallback(() => {
    api.get<VaultDocument[]>("/api/documents").then(setDocs).catch(() => setDocs([]))
  }, [])

  useEffect(load, [load])

  const isClient = user?.role === "client"

  const visible = useMemo(() => {
    if (!docs) return []
    if (kindFilter === "all") return docs
    return docs.filter((d) => d.kind === kindFilter)
  }, [docs, kindFilter])

  const download = useCallback(async (doc: VaultDocument) => {
    setDownloading(doc.id)
    try {
      await downloadDocument(doc.id, doc.original_name)
    } catch {
      toast.error("Could not download this document.")
    } finally {
      setDownloading(null)
    }
  }, [])

  const columns = useMemo<LegacyColumnDef<VaultDocument, unknown>[]>(() => {
    const cols: LegacyColumnDef<VaultDocument, unknown>[] = [
      {
        accessorKey: "original_name",
        header: "Document",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <RiFileTextLine className="size-4 shrink-0 text-primary" />
            <span className="font-medium text-foreground">{row.original.original_name}</span>
          </div>
        ),
      },
      {
        accessorKey: "kind",
        header: "Category",
        cell: ({ row }) => <DocumentKindBadge kind={row.original.kind} />,
      },
    ]
    if (!isClient) {
      cols.push({
        accessorKey: "client_name",
        header: "Client",
        cell: ({ row }) => <span>{row.original.client_name}</span>,
      })
    }
    cols.push(
      {
        accessorKey: "task_title",
        header: "Assignment",
        cell: ({ row }) =>
          row.original.task_id ? (
            <button
              type="button"
              onClick={() => setDrawerTaskId(row.original.task_id!)}
              className="inline-flex items-center gap-1.5 text-left text-primary hover:underline"
            >
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                {formatTaskCode(row.original.task_id)}
              </span>
              <span>{row.original.task_title || `Task #${row.original.task_id}`}</span>
            </button>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: "size",
        header: "Size",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {formatFileSize(row.original.size)}
          </span>
        ),
      },
      {
        accessorKey: "created_at",
        header: "Uploaded",
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="tabular-nums">{formatDateTime(row.original.created_at)}</div>
            {row.original.uploaded_by_name && (
              <div className="text-muted-foreground">by {row.original.uploaded_by_name}</div>
            )}
          </div>
        ),
      },
      {
        id: "download",
        header: "Action",
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            size="xs"
            variant="outline"
            disabled={downloading === row.original.id}
            onClick={() => download(row.original)}
          >
            <RiDownload2Line className="size-3.5" />
            {downloading === row.original.id ? "Downloading…" : "Download"}
          </Button>
        ),
      }
    )
    return cols
  }, [isClient, downloading, download])

  return (
    <div>
      <PageHeader
        title={isClient ? "Deliverables Vault" : "Every document, in context."}
        subtitle={
          isClient
            ? "Securely download completed deliverables and review your uploaded files."
            : "Centralized repository of client uploads, sub-task completion proofs, and final deliverables."
        }
      />

      <Tabs value={kindFilter} onValueChange={setKindFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All Files</TabsTrigger>
          <TabsTrigger value="final">Client Deliverables</TabsTrigger>
          <TabsTrigger value="client_upload">Client Uploads</TabsTrigger>
          {!isClient && <TabsTrigger value="proof">Work Proofs</TabsTrigger>}
        </TabsList>
      </Tabs>

      {!docs ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          searchPlaceholder="Search by filename, client, assignment…"
          emptyMessage="No documents available in this category yet."
        />
      )}

      <TaskDetailDrawer
        taskId={drawerTaskId}
        onClose={() => setDrawerTaskId(null)}
        onSelectTask={(nextId) => setDrawerTaskId(nextId)}
        onChanged={load}
      />
    </div>
  )
}
