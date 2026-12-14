import { useSearchParams } from "react-router-dom"

import { AuthShell } from "@/features/auth/components/AuthShell"
import { ResetPasswordConfirmForm } from "@/features/auth/components/ResetPasswordConfirmForm"

export function ResetPasswordConfirmPage() {
  const [searchParams] = useSearchParams()

  return (
    <AuthShell>
      <ResetPasswordConfirmForm token={searchParams.get("token")} />
    </AuthShell>
  )
}
