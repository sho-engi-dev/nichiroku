import { afterEach, describe, expect, it, vi } from "vitest"

import { ApiError, apiRequest } from "@/lib/api"

function mockFetch(response: Response | Error) {
  const fetchMock = vi.fn(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("apiRequest", () => {
  it("JSONを送り、返ってきたJSONを返す", async () => {
    const fetchMock = mockFetch(jsonResponse(200, { userId: 1 }))

    const result = await apiRequest("/api/auth/login", { method: "POST", body: { email: "a@example.com" } })

    expect(result).toEqual({ userId: 1 })
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "a@example.com" }),
    })
  })

  it("本文のない応答（204）はundefinedを返す", async () => {
    mockFetch(new Response(null, { status: 204 }))

    await expect(apiRequest("/api/auth/logout", { method: "POST" })).resolves.toBeUndefined()
  })

  it("エラー応答はdetailのコードを持つApiErrorにする", async () => {
    mockFetch(jsonResponse(401, { detail: "invalid_credentials" }))

    await expect(apiRequest("/api/auth/login", { method: "POST" })).rejects.toEqual(
      new ApiError(401, "invalid_credentials"),
    )
  })

  it("入力エラー（detailが配列）はvalidation_errorにする", async () => {
    mockFetch(jsonResponse(422, { detail: [{ loc: ["body", "email"], msg: "bad" }] }))

    await expect(apiRequest("/api/auth/signup", { method: "POST" })).rejects.toEqual(
      new ApiError(422, "validation_error"),
    )
  })

  it("サーバーに届かなければnetwork_errorにする", async () => {
    mockFetch(new TypeError("Failed to fetch"))

    await expect(apiRequest("/api/auth/me")).rejects.toEqual(new ApiError(0, "network_error"))
  })

  it("JSONでないエラー応答はhttp_<status>にする", async () => {
    mockFetch(new Response("Bad Gateway", { status: 502 }))

    await expect(apiRequest("/api/auth/me")).rejects.toEqual(new ApiError(502, "http_502"))
  })
})
