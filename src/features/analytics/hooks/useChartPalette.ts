import { useTheme } from "next-themes"
import { useMemo } from "react"

import { readChartPalette, type ChartPalette } from "@/features/analytics/lib/palette"

// テーマが変わったときにだけ CSS 変数を読み直す
export function useChartPalette(): ChartPalette {
  const { resolvedTheme } = useTheme()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => readChartPalette(), [resolvedTheme])
}
