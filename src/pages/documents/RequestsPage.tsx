import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { LegacyColumnDef } from "@tanstack/react-table/legacy"
import { RiCheckboxCircleLine, RiCloseCircleLine, RiDownload2Line, RiTimeLine, RiUploadCloud2Line } from "@remixicon/react"
import { api, downloadDocument } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatDateTime, formatTaskCode } from "@/lib/format"
import type { DocumentRequest } from "@/lib/types"
import { DataTable } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { TaskDetailDrawer } from "@/pages/tasks/components/TaskDetailDrawer"
import { toast } from "sonner"

export default function RequestsPage() {
  const { user } = useAuth()
  const [requests, setRequests] = useState<DocumentRequest[] | null>(null)
  const [tab, setTab] = useState("all")
  const [uploading, setUploading] = useState<number | null>(null)
  const [drawerTaskId, setDrawerTaskId] = useState<number | null>(null)
  const [rejectTarget, setRejectTarget] = useState<{ id: number; item_name: string } | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const fileInputs = useRef<Record<number, HTMLInputElement | null>>({})

  const load = useCallback(() => {
    api.get<DocumentRequest[]>("/api/document-requests").then(setRequests).catch(() => setRequests([]))
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 20000)
    return () => clearInterval(timer)
  }, [load])

  const isClient = user?.role === "client"

  const upload = useCallback(
    async (reqId: number, file: File | undefined) => {
      if (!file) return
      if (file.size > 25 * 1024 * 1024) {
        toast.error("File exceeds the 25 MB upload limit.")
        return
      }
      setUploading(reqId)
      try {
        const fd = new FormData()
        fd.append("file", file)
        await api.upload(`/api/document-requests/${reqId}/upload`, fd)
        toast.success(`Uploaded "${file.name}"`)
        load()
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed")
      } finally {
        setUploading(null)
        if (fileInputs.current[reqId]) fileInputs.current[reqId]!.value = ""
      }
    },
    [load]
  )

  const rejectDocument = async () => {
    if (!rejectTarget) return
    try {
      await api.post(`/api/document-requests/${rejectTarget.id}/reject`, { reason: rejectReason.trim() })
      toast.success(`Re-upload requested for "${rejectTarget.item_name}"`)
      setRejectTarget(null)
      setRejectReason("")
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to request re-upload")
    }
  }

  const filtered = useMemo(() => {
    if (!requests) return []
    if (tab === "pending") return requests.filter((r) => r.status === "pending")
    if (tab === "uploaded") return requests.filter((r) => r.status === "uploaded")
    return requests
  }, [requests, tab])

  const pendingCount = requests ? requests.filter((r) => r.status === "pending").length : 0
  const uploadedCount = requests ? requests.filter((r) => r.status === "uploaded").length : 0
  const totalCount = requests ? requests.length : 0
  const pct = totalCount > 0 ? Math.round((uploadedCount / totalCount) * 100) : 0

  const columns = useMemo<LegacyColumnDef<DocumentRequest, unknown>[]>(() => {
    const base: LegacyColumnDef<DocumentRequest, unknown>[] = []
    if (!isClient) {
      base.push({
        accessorKey: "client_name",
        header: "Client",
        cell: ({ row }) => <span className="font-medium">{row.original.client_name}</span>,
      })
    }
    base.push(
      {
        accessorKey: "item_name",
        header: "Required Document",
        cell: ({ row }) => <span className="font-medium text-foreground">{row.original.item_name}</span>,
      },
      {
        accessorKey: "task_title",
        header: "Assignment",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setDrawerTaskId(row.original.task_id)}
            className="inline-flex items-center gap-1.5 text-left text-primary hover:underline"
          >
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {formatTaskCode(row.original.task_id)}
            </span>
            <span>{row.original.task_title}</span>
          </button>
        ),
      },
      isClient
        ? {
            accessorKey: "created_at",
            header: "Requested On",
            cell: ({ row }) => (
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatDateTime(row.original.created_at)}
              </span>
            ),
          }
        : {
            accessorKey: "requested_by_name",
            header: "Requested By",
            cell: ({ row }) => <span className="text-xs">{row.original.requested_by_name}</span>,
          },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) =>
          row.original.status === "uploaded" ? (
            <Badge
              variant="outline"
              className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <RiCheckboxCircleLine className="size-3" />
              Uploaded
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="gap-1 border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
            >
              <RiTimeLine className="size-3" />
              Pending
            </Badge>
          ),
      },
      isClient
        ? {
            id: "action",
            header: "Upload",
            enableSorting: false,
            cell: ({ row }) => {
              const r = row.original
              return (
                <div>
                  <input
                    ref={(el) => {
                      fileInputs.current[r.id] = el
                    }}
                    type="file"
                    className="hidden"
                    onChange={(e) => upload(r.id, e.target.files?.[0])}
                  />
                  <Button
                    size="xs"
                    variant={r.status === "uploaded" ? "outline" : "default"}
                    disabled={uploading === r.id}
                    onClick={() => fileInputs.current[r.id]?.click()}
                  >
                    <RiUploadCloud2Line className="size-3.5" />
                    {uploading === r.id ? "Uploading…" : r.status === "uploaded" ? "Re-upload" : "Upload File"}
                  </Button>
                </div>
              )
            },
          }
        : {
            id: "file",
            header: "Uploaded File",
            enableSorting: false,
            cell: ({ row }) => {
              const r = row.original
              if (!r.uploaded_document_id) return <span className="text-xs text-muted-foreground">—</span>
              return (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => downloadDocument(r.uploaded_document_id!, r.uploaded_file_name || "document")}
                  >
                    <RiDownload2Line className="size-3.5" />
                    {r.uploaded_file_name}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    title="Reject & ask client to re-upload"
                    onClick={() => setRejectTarget({ id: r.id, item_name: r.item_name })}
                  >
                    <RiCloseCircleLine className="size-3.5 text-amber-600" />
                  </Button>
                </div>
              )
            },
          }
    )
    return base
  }, [isClient, uploading, upload])

  return (
    <div>
      <PageHeader
        title={isClient ? "Documents to Provide" : "Document Requests"}
        subtitle={
          isClient
            ? "Your CA firm requires the items below. Upload files directly against each request."
            : "Monitor itemized document requisitions and client uploads across assignments."
        }
      />

      {isClient && pendingCount > 0 && (
        <Alert className="mb-5 border-amber-300/70 bg-amber-50/70 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-100">
          <RiTimeLine className="size-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle>{pendingCount} Pending Document{pendingCount === 1 ? "" : "s"} Required</AlertTitle>
          <AlertDescription className="text-amber-900/90 dark:text-amber-200/90">
            Click Upload against any pending item below (up to 25 MB per file) so your CA engagement team can proceed.
          </AlertDescription>
        </Alert>
      )}

      {totalCount > 0 && (
        <Card className="mb-5 py-4">
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">
                Fulfillment Progress: {uploadedCount} of {totalCount} item(s) uploaded
              </span>
              <span className="font-mono text-muted-foreground tabular-nums">{pct}%</span>
            </div>
            <Progress value={pct} className="h-2" />
          </CardContent>
        </Card>
      )}

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All ({totalCount})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({pendingCount})</TabsTrigger>
          <TabsTrigger value="uploaded">Uploaded ({uploadedCount})</TabsTrigger>
        </TabsList>
      </Tabs>

      {!requests ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          searchPlaceholder="Search by document item, client, or assignment…"
          emptyMessage={
            isClient
              ? "Nothing pending — no documents are currently requested from you."
              : "No document requests match this filter."
          }
        />
      )}

      <TaskDetailDrawer
        taskId={drawerTaskId}
        onClose={() => setDrawerTaskId(null)}
        onSelectTask={(nextId) => setDrawerTaskId(nextId)}
        onChanged={load}
      />

      <Dialog open={!!rejectTarget} onOpenChange={(v) => !v && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request Re-upload</DialogTitle>
            <DialogDescription>
              Ask the client to re-upload &ldquo;{rejectTarget?.item_name}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-reject-reason">Reason / Remarks</Label>
              <Textarea
                id="req-reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Incorrect period or missing signature"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button onClick={rejectDocument}>Send Re-upload Request</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
