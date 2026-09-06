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

const signupSchema = z.object({
  name: z.string().trim().min(1, "お名前を入力してください"),
  email: z
    .string()
    .min(1, "メールアドレスを入力してください")
    .email("メールアドレスの形式が正しくありません"),
  password: z.string().min(8, "8文字以上で入力してください"),
})

type SignupFormValues = z.infer<typeof signupSchema>

export function SignupForm() {
  const navigate = useNavigate()
  const { signUp, signInWithGoogle } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({ resolver: zodResolver(signupSchema) })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await signUp(values.email, values.password, values.name)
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
          はじめまして
        </p>
        <p className="text-[12px] text-muted-foreground lg:text-[13px]">
          登録は30秒で終わります
        </p>
      </div>

      <GoogleAuthButton
        label="Googleで登録"
        onClick={handleGoogleClick}
        disabled={isGoogleSubmitting || isSubmitting}
      />

      <AuthDivider label="または" />

      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="signup-name" className="text-[13px] font-normal text-muted-foreground">
          お名前
        </Label>
        <Input
          id="signup-name"
          type="text"
          placeholder="山田 太郎"
          autoComplete="name"
          className="h-11 rounded-[6px] border-input bg-card px-[14px] text-sm placeholder:text-muted-foreground-soft"
          {...register("name")}
        />
        {errors.name && (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="signup-email" className="text-[13px] font-normal text-muted-foreground">
          メールアドレス
        </Label>
        <Input
          id="signup-email"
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
        <Label htmlFor="signup-password" className="text-[13px] font-normal text-muted-foreground">
          パスワード
        </Label>
        <Input
          id="signup-password"
          type="password"
          placeholder="8文字以上で入力"
          autoComplete="new-password"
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
        登録して始める
      </Button>

      <div className="flex w-full items-center justify-center gap-[5px] text-[13px]">
        <span className="text-muted-foreground">アカウントをお持ちの方は</span>
        <Link to="/login" className="text-primary-deep underline underline-offset-2">
          ログイン
        </Link>
      </div>
    </form>
  )
}
