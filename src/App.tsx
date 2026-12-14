import { ThemeProvider } from "next-themes"
import { Navigate, Route, Routes } from "react-router-dom"

import { AppLayout } from "@/components/layout/AppLayout"
import { PrivateRoute } from "@/components/PrivateRoute"
import { Toaster } from "@/components/ui/sonner"
import { ReportsProvider } from "@/features/reports/hooks/useReports"
import { SettingsProvider } from "@/features/settings/hooks/useSettings"
import { TagsProvider } from "@/features/tasks/hooks/useTags"
import { TasksProvider } from "@/features/tasks/hooks/useTasks"
import { AuthProvider } from "@/hooks/useAuth"
import { AnalyticsPage } from "@/pages/AnalyticsPage"
import { DashboardPage } from "@/pages/DashboardPage"
import { LoginPage } from "@/pages/LoginPage"
import { ReportDetailPage } from "@/pages/ReportDetailPage"
import { ReportsPage } from "@/pages/ReportsPage"
import { ResetPasswordConfirmPage } from "@/pages/ResetPasswordConfirmPage"
import { ResetPasswordPage } from "@/pages/ResetPasswordPage"
import { SettingsPage } from "@/pages/SettingsPage"
import { SignupPage } from "@/pages/SignupPage"
import { TaskDetailPage } from "@/pages/TaskDetailPage"
import { TasksPage } from "@/pages/TasksPage"

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <AuthProvider>
        <SettingsProvider>
          <TasksProvider>
            <TagsProvider>
              <ReportsProvider>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/reset-password/confirm" element={<ResetPasswordConfirmPage />} />

                  <Route element={<PrivateRoute />}>
                    <Route element={<AppLayout />}>
                      <Route path="/" element={<DashboardPage />} />
                      <Route path="/tasks" element={<TasksPage />} />
                      <Route path="/tasks/:id" element={<TaskDetailPage />} />
                      <Route path="/reports" element={<ReportsPage />} />
                      <Route path="/reports/:date" element={<ReportDetailPage />} />
                      <Route path="/analytics" element={<AnalyticsPage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                    </Route>
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                <Toaster position="bottom-center" />
              </ReportsProvider>
            </TagsProvider>
          </TasksProvider>
        </SettingsProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
