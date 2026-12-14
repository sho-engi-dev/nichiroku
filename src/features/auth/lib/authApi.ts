import { z } from "zod"

import { ApiError, apiRequest } from "@/lib/api"
import type { AuthUser } from "@/types"

const authUserSchema = z.object({
  userId: z.number(),
  userName: z.string(),
  email: z.string(),
  hasPassword: z.boolean(),
  timeZone: z.string(),
  colorTheme: z.enum(["light", "dark"]),
  weekStartDay: z.enum(["monday", "sunday"]),
}) satisfies z.ZodType<AuthUser>

function toAuthUser(data: unknown): AuthUser {
  return authUserSchema.parse(data)
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    return toAuthUser(await apiRequest("/api/auth/me"))
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export async function loginWithPassword(email: string, password: string): Promise<AuthUser> {
  return toAuthUser(await apiRequest("/api/auth/login", { method: "POST", body: { email, password } }))
}

export async function signupWithPassword(userName: string, email: string, password: string): Promise<AuthUser> {
  return toAuthUser(
    await apiRequest("/api/auth/signup", { method: "POST", body: { userName, email, password } }),
  )
}

// 初めての人はここで登録される
export async function loginWithGoogleCode(code: string): Promise<AuthUser> {
  return toAuthUser(await apiRequest("/api/auth/google", { method: "POST", body: { code } }))
}

export async function logout(): Promise<void> {
  await apiRequest("/api/auth/logout", { method: "POST" })
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiRequest("/api/auth/password-reset", { method: "POST", body: { email } })
}

export async function confirmPasswordReset(token: string, newPassword: string): Promise<void> {
  await apiRequest("/api/auth/password-reset/confirm", { method: "POST", body: { token, newPassword } })
}
