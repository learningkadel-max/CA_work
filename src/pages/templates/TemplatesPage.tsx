import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { RiAddLine, RiEditLine, RiFileList3Line, RiPlayLine } from "@remixicon/react"
import { api } from "@/lib/api"
import type { TaskTemplate } from "@/lib/types"
import { PageHeader } from "@/components/common/PageHeader"
import { FrequencyBadge } from "@/components/common/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toast } from "sonner"
import { TemplateFormDialog } from "./components/TemplateFormDialog"

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TaskTemplate[] | null>(null)
  const [category, setCategory] = useState("All")
  const [showDialog, setShowDialog] = useState(false)
  const [editing, setEditing] = useState<TaskTemplate | null>(null)

  const load = useCallback(() => {
    api.get<TaskTemplate[]>("/api/templates").then(setTemplates).catch(() => setTemplates([]))
  }, [])
  useEffect(load, [load])

  const categories = useMemo(() => {
    if (!templates) return ["All"]
    const set = new Set(templates.map((t) => t.category || "General"))
    return ["All", ...Array.from(set)]
  }, [templates])

  const visible = useMemo(() => {
    if (!templates) return []
    if (category === "All") return templates
    return templates.filter((t) => (t.category || "General") === category)
  }, [templates, category])

  const toggleActive = async (t: TaskTemplate) => {
    try {
      await api.patch(`/api/templates/${t.id}`, { active: !t.active })
      toast.success(t.active ? "Template disabled" : "Template enabled")
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update template")
    }
  }

  return (
    <div>
      <PageHeader
        title="Good processes, repeated."
        subtitle="Built-in CA compliance checklists with predefined sub-tasks and recurring frequencies."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setShowDialog(true)
            }}
          >
            <RiAddLine className="size-4" />
            New template
          </Button>
        }
      />

      <div className="mb-5">
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[category]}
          onValueChange={(vals) => {
            const next = vals[vals.length - 1]
            if (next) setCategory(next)
          }}
          className="flex-wrap"
        >
          {categories.map((cat) => (
            <ToggleGroupItem key={cat} value={cat}>
              {cat}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {!templates ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Empty className="border bg-card py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RiFileList3Line className="size-5 text-muted-foreground" />
            </EmptyMedia>
            <EmptyTitle>No templates in this category</EmptyTitle>
            <EmptyDescription>Create a predefined CA service checklist or switch categories.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((t) => (
            <Card key={t.id} className={t.active ? "" : "opacity-60"}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <CardTitle className="text-base">{t.name}</CardTitle>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {t.category && <Badge variant="secondary">{t.category}</Badge>}
                    <FrequencyBadge frequency={t.default_frequency} />
                    <Badge variant="outline" className="tabular-nums">
                      {t.subtasks.length} sub-tasks
                    </Badge>
                    {!t.active && <Badge variant="outline">Inactive</Badge>}
                  </div>
                  {t.description && <CardDescription>{t.description}</CardDescription>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Switch checked={!!t.active} onCheckedChange={() => toggleActive(t)} />
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Edit ${t.name}`}
                    onClick={() => {
                      setEditing(t)
                      setShowDialog(true)
                    }}
                  >
                    <RiEditLine className="size-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <ol className="list-decimal space-y-1 pl-5 text-sm text-foreground/90">
                  {t.subtasks.map((s) => (
                    <li key={s.id}>{s.title}</li>
                  ))}
                </ol>
                {!!t.active && (
                  <div className="flex items-center justify-between border-t pt-3">
                    <span className="text-[11px] text-muted-foreground">Evidence required · TL review</span>
                    <Button size="xs" variant="outline" render={<Link to={`/tasks?create=1&templateId=${t.id}`} />}>
                      <RiPlayLine className="size-3.5" />
                      Use template
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showDialog && (
        <TemplateFormDialog onClose={() => setShowDialog(false)} onSaved={load} editing={editing} />
      )}
    </div>
  )
}
