// グラフ用パレット（藍の濃淡）。実際の色は CSS 変数（--chart-1〜5 / --chart-track）から読み、
// ダークモードでも自動で切り替わる。ここの値は変数が読めないとき（SSR等）の予備。
export const CHART_FALLBACK = {
  series: ["#5c7fa8", "#8aa6c4", "#b9ccde", "#3d5a78", "#d9e3ec"],
  track: "#e7eef4",
  tick: "#7c8692",
}

export type ChartPalette = {
  series: string[]
  track: string
  tick: string
}

export function readCssColor(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

export function readChartPalette(): ChartPalette {
  return {
    series: CHART_FALLBACK.series.map((fallback, i) => readCssColor(`--chart-${i + 1}`, fallback)),
    track: readCssColor("--chart-track", CHART_FALLBACK.track),
    tick: readCssColor("--muted-foreground-soft", CHART_FALLBACK.tick),
  }
}
