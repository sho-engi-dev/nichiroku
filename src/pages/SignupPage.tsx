import { AuthShell } from "@/features/auth/components/AuthShell"
import { SignupForm } from "@/features/auth/components/SignupForm"

export function SignupPage() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  )
}
