import { useEffect } from "react"

import { preloadGoogleSignIn } from "@/features/auth/lib/googleSignIn"

type GoogleAuthButtonProps = {
  label: string
  onClick: () => void | Promise<void>
  disabled?: boolean
}

export function GoogleAuthButton({ label, onClick, disabled = false }: GoogleAuthButtonProps) {
  useEffect(() => {
    preloadGoogleSignIn().catch(() => {
      // 失敗してもクリック時に再試行する
    })
  }, [])

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-[9px] rounded-[6px] border border-input bg-card px-6 py-3 transition-colors hover:bg-accent-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft">
        <span className="font-mono text-[11px] font-medium text-primary-deep">
          G
        </span>
      </span>
      <span className="text-[15px] font-medium text-foreground">{label}</span>
    </button>
  )
}
