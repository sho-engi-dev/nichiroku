export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="flex w-full items-center gap-3">
      <div className="h-px flex-1 bg-input" />
      <span className="text-[12px] text-muted-foreground-soft">{label}</span>
      <div className="h-px flex-1 bg-input" />
    </div>
  )
}
