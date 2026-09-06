type WeeklySummaryProps = {
  title: string
  text: string
}

export function WeeklySummary({ title, text }: WeeklySummaryProps) {
  return (
    <div className="flex w-full flex-col gap-2 rounded-[10px] bg-accent-soft px-5 py-4">
      <p className="text-sm font-medium text-primary-deep">{title}</p>
      <p className="text-sm leading-relaxed text-primary-deep">{text}</p>
    </div>
  )
}
