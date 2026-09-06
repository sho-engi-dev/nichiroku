import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router-dom"
import { z } from "zod"

import { getAuthErrorMessage } from "@/features/auth/lib/authErrors"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/hooks/useAuth"

const resetPasswordSchema = z.object({
  email: z
    .string()
    .min(1, "メールアドレスを入力してください")
    .email("メールアドレスの形式が正しくありません"),
})

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>

export function ResetPasswordForm() {
  const { sendPasswordReset } = useAuth()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await sendPasswordReset(values.email)
      setSentTo(values.email)
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    }
  })

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-[18px] text-center">
        <p className="font-serif text-[19px] text-heading lg:text-[22px]">
          再設定用のリンクを送りました
        </p>
        <p className="text-[13px] text-muted-foreground">
          {sentTo} 宛にメールをお送りしました。届いたリンクからパスワードを再設定してください。
        </p>
        <Link
          to="/login"
          className="text-[13px] text-primary-deep underline underline-offset-2"
        >
          ログインに戻る
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[18px]">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <p className="font-serif text-[19px] text-heading lg:text-[22px]">
          パスワードの再設定
        </p>
      </div>

      <p className="text-[13px] text-muted-foreground">
        登録済みのメールアドレスに、再設定用のリンクをお送りします。
      </p>

      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="reset-email" className="text-[13px] font-normal text-muted-foreground">
          メールアドレス
        </Label>
        <Input
          id="reset-email"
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

      {formError && (
        <p className="text-center text-xs text-destructive">{formError}</p>
      )}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-[42px] w-full rounded-[6px] bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
      >
        再設定メールを送る
      </Button>

      <div className="flex w-full items-center justify-center">
        <Link
          to="/login"
          className="text-[13px] text-primary-deep underline underline-offset-2"
        >
          ログインに戻る
        </Link>
      </div>
    </form>
  )
}
