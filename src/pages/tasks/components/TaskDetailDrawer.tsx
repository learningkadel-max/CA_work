import { Link } from "react-router-dom"
import { RiExternalLinkLine } from "@remixicon/react"
import { formatTaskCode } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { TaskDetailContent } from "./TaskDetailContent"

interface TaskDetailDrawerProps {
  taskId: number | null
  onClose: () => void
  onSelectTask?: (id: number) => void
  onChanged?: () => void
}

export function TaskDetailDrawer({ taskId, onClose, onSelectTask, onChanged }: TaskDetailDrawerProps) {
  return (
    <Sheet open={taskId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full p-0 sm:max-w-2xl lg:max-w-3xl">
        {taskId !== null && (
          <>
            <SheetHeader className="flex flex-row items-center justify-between gap-3 border-b px-5 py-4 pr-12">
              <div>
                <SheetTitle className="font-mono text-sm font-semibold text-primary">
                  {formatTaskCode(taskId)} · Assignment Workspace
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Delegate sub-tasks, verify proof attachments, and manage client deliverables
                </SheetDescription>
              </div>
              <Button size="xs" variant="outline" render={<Link to={`/tasks/${taskId}`} />} onClick={onClose}>
                <RiExternalLinkLine className="size-3.5" />
                Full Page
              </Button>
            </SheetHeader>
            <ScrollArea className="h-[calc(100vh-5.5rem)]">
              <div className="p-5">
                <TaskDetailContent
                  taskId={taskId}
                  compact
                  onNavigateTask={(nextId) => onSelectTask?.(nextId)}
                  onChanged={onChanged}
                />
              </div>
            </ScrollArea>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
