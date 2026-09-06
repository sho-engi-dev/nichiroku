import { useEffect, useState } from "react"

export function useElapsedTime(startedAt: Date | null): number {
  const [elapsedMs, setElapsedMs] = useState(() =>
    startedAt ? Date.now() - startedAt.getTime() : 0,
  )

  useEffect(() => {
    if (!startedAt) {
      setElapsedMs(0)
      return
    }
    setElapsedMs(Date.now() - startedAt.getTime())
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - startedAt.getTime())
    }, 1000)
    return () => clearInterval(interval)
  }, [startedAt])

  return elapsedMs
}
