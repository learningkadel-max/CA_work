import { Link, useNavigate, useParams } from "react-router-dom"
import { RiArrowLeftLine } from "@remixicon/react"
import { TaskDetailContent } from "./components/TaskDetailContent"

export default function TaskDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const taskId = Number(id)

  if (!Number.isFinite(taskId)) {
    return (
      <div className="space-y-4">
        <Link to="/tasks" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
          <RiArrowLeftLine className="size-4" />
          Back to Work Management
        </Link>
        <p className="text-sm text-destructive">Invalid task ID.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Link to="/tasks" className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
        <RiArrowLeftLine className="size-3.5" />
        Back to Work Management
      </Link>
      <TaskDetailContent taskId={taskId} onNavigateTask={(nextId) => navigate(`/tasks/${nextId}`)} />
    </div>
  )
}
