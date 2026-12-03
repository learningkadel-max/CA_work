import { lazy, Suspense } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { AuthProvider, useAuth } from "@/lib/auth"
import { Layout } from "@/components/layout/Layout"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

const LoginPage = lazy(() => import("@/pages/auth/LoginPage"))
const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"))
const TasksPage = lazy(() => import("@/pages/tasks/TasksPage"))
const TaskDetailPage = lazy(() => import("@/pages/tasks/TaskDetailPage"))
const ClientsPage = lazy(() => import("@/pages/clients/ClientsPage"))
const EmployeesPage = lazy(() => import("@/pages/team/EmployeesPage"))
const TemplatesPage = lazy(() => import("@/pages/templates/TemplatesPage"))
const RequestsPage = lazy(() => import("@/pages/documents/RequestsPage"))
const DocumentsPage = lazy(() => import("@/pages/documents/DocumentsPage"))
const CalendarPage = lazy(() => import("@/pages/calendar/CalendarPage"))
const ReportsPage = lazy(() => import("@/pages/reports/ReportsPage"))
const SettingsPage = lazy(() => import("@/pages/settings/SettingsPage"))
const AuditLogsPage = lazy(() => import("@/pages/settings/AuditLogsPage"))

function AppLoader() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-6">
      <div className="flex items-center gap-2.5 rounded-full border bg-card px-4 py-2 shadow-xs">
        <Spinner className="size-4 text-primary" />
        <span className="text-sm font-medium text-foreground">Loading CAWork Practice OS…</span>
      </div>
      <div className="w-full max-w-md space-y-3">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  )
}

function PageFallback() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner className="size-4 text-primary" />
        <span>Loading module…</span>
      </div>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

function Protected() {
  const { user, loading } = useAuth()
  if (loading) return <AppLoader />
  if (!user) return <Navigate to="/login" replace />
  return <Layout />
}

function StaffOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (user?.role === "client") return <Navigate to="/" replace />
  return <>{children}</>
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (user?.role !== "admin") return <Navigate to="/" replace />
  return <>{children}</>
}

export function App() {
  return (
    <TooltipProvider delay={200}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<Protected />}>
                <Route index element={<DashboardPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="tasks/:id" element={<TaskDetailPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="requests" element={<RequestsPage />} />
                <Route path="documents" element={<DocumentsPage />} />
                <Route
                  path="reports"
                  element={
                    <StaffOnly>
                      <ReportsPage />
                    </StaffOnly>
                  }
                />
                <Route
                  path="clients"
                  element={
                    <StaffOnly>
                      <ClientsPage />
                    </StaffOnly>
                  }
                />
                <Route
                  path="employees"
                  element={
                    <AdminOnly>
                      <EmployeesPage />
                    </AdminOnly>
                  }
                />
                <Route
                  path="templates"
                  element={
                    <AdminOnly>
                      <TemplatesPage />
                    </AdminOnly>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <AdminOnly>
                      <SettingsPage />
                    </AdminOnly>
                  }
                />
                <Route
                  path="audit-logs"
                  element={
                    <AdminOnly>
                      <AuditLogsPage />
                    </AdminOnly>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
      </AuthProvider>
    </TooltipProvider>
  )
}

export default App
