import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import { z } from "zod"

import { AuthDivider } from "@/features/auth/components/AuthDivider"
import { GoogleAuthButton } from "@/features/auth/components/GoogleAuthButton"
import { getAuthErrorMessage } from "@/features/auth/lib/authErrors"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/hooks/useAuth"

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "メールアドレスを入力してください")
    .email("メールアドレスの形式が正しくありません"),
  password: z.string().min(1, "パスワードを入力してください"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginForm() {
  const navigate = useNavigate()
  const { signIn, signInWithGoogle } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await signIn(values.email, values.password)
      navigate("/")
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    }
  })

  const handleGoogleClick = async () => {
    setFormError(null)
    setIsGoogleSubmitting(true)
    try {
      await signInWithGoogle()
      navigate("/")
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    } finally {
      setIsGoogleSubmitting(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[18px]">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <p className="font-serif text-[19px] text-heading lg:text-[22px]">
          おかえりなさい
        </p>
        <p className="text-[12px] text-muted-foreground lg:text-[13px]">
          記録のつづきを始めましょう
        </p>
      </div>

      <GoogleAuthButton
        label="Googleでログイン"
        onClick={handleGoogleClick}
        disabled={isGoogleSubmitting || isSubmitting}
      />

      <AuthDivider label="または" />

      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="login-email" className="text-[13px] font-normal text-muted-foreground">
          メールアドレス
        </Label>
        <Input
          id="login-email"
          type="email"
          placeholder="name@example.com"
          autoComplete="email"
          className="h-11 rounded-[6px] border-input bg-card px-[14px] text-sm placeholder:text-muted-foreground-soft"
          {...register("email")}
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="login-password" className="text-[13px] font-normal text-muted-foreground">
          パスワード
        </Label>
        <Input
          id="login-password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          className="h-11 rounded-[6px] border-input bg-card px-[14px] text-sm placeholder:text-muted-foreground-soft"
          {...register("password")}
        />
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      {formError && (
        <p className="text-center text-xs text-destructive">{formError}</p>
      )}

      <Button
        type="submit"
        disabled={isSubmitting || isGoogleSubmitting}
        className="h-[42px] w-full rounded-[6px] bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
      >
        ログインする
      </Button>

      <div className="flex w-full items-center justify-between text-[12px] text-primary-deep lg:text-[13px]">
        <Link to="/reset-password" className="underline underline-offset-2">
          パスワードをお忘れですか？
        </Link>
        <Link to="/signup" className="underline underline-offset-2">
          新規登録はこちら
        </Link>
      </div>
    </form>
  )
}
