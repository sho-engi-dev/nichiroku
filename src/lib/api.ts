/** code はバックエンドが detail に入れるエラーコード */
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string) {
    super(code)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
}

function errorCodeFrom(status: number, data: unknown): string {
  if (typeof data === "object" && data !== null && "detail" in data) {
    const { detail } = data
    if (typeof detail === "string") return detail
    // FastAPI の入力エラーは detail が配列になる
    if (Array.isArray(detail)) return "validation_error"
  }
  return `http_${status}`
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text === "") return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

// 戻り値の形は呼び出し側で zod を使って確かめる
export async function apiRequest(path: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = "GET", body } = options
  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiError(0, "network_error")
  }

  const data = await readJson(response)
  if (!response.ok) throw new ApiError(response.status, errorCodeFrom(response.status, data))
  return data
}
