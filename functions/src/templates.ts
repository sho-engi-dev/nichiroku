export type EmailContent = {
  subject: string
  text: string
  html: string
}

const APP_NAME = "日録"

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function wrapHtml(title: string, bodyLines: string[], linkLabel: string, url: string): string {
  const paragraphs = bodyLines.map((line) => `<p style="margin:0 0 12px;">${line}</p>`).join("")
  return [
    `<div style="font-family:'Zen Kaku Gothic New','Hiragino Sans',sans-serif;background:#f8f9f6;padding:24px;color:#2c333b;">`,
    `<div style="max-width:520px;margin:0 auto;background:#fdfdfb;border:1px solid #d9dddb;border-radius:10px;padding:24px;">`,
    `<p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;color:#59626d;">${APP_NAME}</p>`,
    `<h1 style="margin:0 0 16px;font-size:20px;color:#3d5a78;">${title}</h1>`,
    paragraphs,
    `<p style="margin:20px 0 0;"><a href="${url}" style="display:inline-block;background:#5c7fa8;color:#fdfdfb;text-decoration:none;padding:10px 20px;border-radius:6px;">${linkLabel}</a></p>`,
    `<p style="margin:24px 0 0;font-size:11px;color:#7c8692;">このメールは${APP_NAME}の設定「通知・リマインド」からいつでも止められます。</p>`,
    `</div></div>`,
  ].join("")
}

export function buildReportReminder(params: {
  dateLabel: string
  completedCount: number
  url: string
}): EmailContent {
  const { dateLabel, completedCount, url } = params
  const countLine =
    completedCount > 0
      ? `今日完了したタスクは${completedCount}件。すでに日報の下書きに入っています。`
      : "今日はまだ完了したタスクがありません。ひとことだけでも残しておきましょう。"
  const subject = `【${APP_NAME}】${dateLabel}の日報がまだ提出されていません`
  const text = [
    `${dateLabel}の日報が、まだ提出されていません。`,
    countLine,
    `日報を書く: ${url}`,
  ].join("\n")
  const html = wrapHtml(
    `${dateLabel}の日報がまだです`,
    [escapeHtml(`${dateLabel}の日報が、まだ提出されていません。`), escapeHtml(countLine)],
    "日報を書く",
    url,
  )
  return { subject, text, html }
}

export function buildDueReminder(params: {
  tomorrowLabel: string
  taskTitles: string[]
  url: string
}): EmailContent {
  const { tomorrowLabel, taskTitles, url } = params
  const subject = `【${APP_NAME}】明日（${tomorrowLabel}）が期限のタスクが${taskTitles.length}件あります`
  const listText = taskTitles.map((title) => `・${title}`).join("\n")
  const text = [`明日（${tomorrowLabel}）が期限のタスクです。`, listText, `タスクを見る: ${url}`].join("\n\n")
  const listHtml = `<ul style="margin:0 0 12px;padding-left:20px;">${taskTitles
    .map((title) => `<li style="margin:4px 0;">${escapeHtml(title)}</li>`)
    .join("")}</ul>`
  const html = wrapHtml(
    `明日が期限のタスク ${taskTitles.length}件`,
    [escapeHtml(`明日（${tomorrowLabel}）が期限のタスクです。`), listHtml],
    "タスクを見る",
    url,
  )
  return { subject, text, html }
}

export function buildHabitNudge(params: {
  habits: { title: string; gapDays: number }[]
  url: string
}): EmailContent {
  const { habits, url } = params
  const subject = `【${APP_NAME}】${habits[0].title}、${habits[0].gapDays}日お休みしています`
  const lines = habits.map((habit) => `・${habit.title}（${habit.gapDays}日お休み）`)
  const text = [
    "しばらく記録のない習慣があります。今日から、また少しずつ。",
    lines.join("\n"),
    `今日のタスクを見る: ${url}`,
  ].join("\n\n")
  const listHtml = `<ul style="margin:0 0 12px;padding-left:20px;">${habits
    .map(
      (habit) =>
        `<li style="margin:4px 0;">${escapeHtml(habit.title)}<span style="color:#7c8692;">（${habit.gapDays}日お休み）</span></li>`,
    )
    .join("")}</ul>`
  const html = wrapHtml(
    "習慣の声かけ",
    [escapeHtml("しばらく記録のない習慣があります。今日から、また少しずつ。"), listHtml],
    "今日のタスクを見る",
    url,
  )
  return { subject, text, html }
}
