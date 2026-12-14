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

const resetPasswordConfirmSchema = z.object({
  newPassword: z.string().min(8, "8文字以上で入力してください"),
})

type ResetPasswordConfirmFormValues = z.infer<typeof resetPasswordConfirmSchema>

type ResetPasswordConfirmFormProps = {
  token: string | null
}

const linkClassName = "text-[13px] text-primary-deep underline underline-offset-2"

export function ResetPasswordConfirmForm({ token }: ResetPasswordConfirmFormProps) {
  const { confirmPasswordReset } = useAuth()
  const [isDone, setIsDone] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordConfirmFormValues>({
    resolver: zodResolver(resetPasswordConfirmSchema),
  })

  const onSubmit = handleSubmit(async (values) => {
    if (!token) return
    setFormError(null)
    try {
      await confirmPasswordReset(token, values.newPassword)
      setIsDone(true)
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    }
  })

  if (!token || isDone) {
    return (
      <div className="flex flex-col items-center gap-[18px] text-center">
        <p className="font-serif text-[19px] text-heading lg:text-[22px]">
          {isDone ? "パスワードを再設定しました" : "リンクを確認できませんでした"}
        </p>
        <p className="text-[13px] break-words text-muted-foreground">
          {isDone
            ? "新しいパスワードでログインしてください。"
            : "メールのリンクをもう一度開くか、再設定メールを送り直してください。"}
        </p>
        <Link to={isDone ? "/login" : "/reset-password"} className={linkClassName}>
          {isDone ? "ログインへ" : "再設定メールを送り直す"}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[18px]">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <p className="font-serif text-[19px] text-heading lg:text-[22px]">
          新しいパスワードの設定
        </p>
      </div>

      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="reset-new-password" className="text-[13px] font-normal text-muted-foreground">
          新しいパスワード
        </Label>
        <Input
          id="reset-new-password"
          type="password"
          placeholder="8文字以上で入力"
          autoComplete="new-password"
          className="h-11 rounded-[6px] border-input bg-card px-[14px] text-sm placeholder:text-muted-foreground-soft"
          {...register("newPassword")}
        />
        {errors.newPassword && (
          <p className="text-xs text-destructive">{errors.newPassword.message}</p>
        )}
      </div>

      {formError && (
        <p className="text-center text-xs break-words text-destructive">{formError}</p>
      )}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-[42px] w-full rounded-[6px] bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
      >
        パスワードを設定する
      </Button>

      <div className="flex w-full items-center justify-center">
        <Link to="/login" className={linkClassName}>
          ログインに戻る
        </Link>
      </div>
    </form>
  )
}
