import { AuthShell } from "@/features/auth/components/AuthShell"
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm"

export function ResetPasswordPage() {
  return (
    <AuthShell>
      <ResetPasswordForm />
    </AuthShell>
  )
}
