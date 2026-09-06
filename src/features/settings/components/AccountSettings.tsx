import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getAuthErrorMessage } from "@/features/auth/lib/authErrors"
import { getDisplayName } from "@/features/auth/lib/displayName"
import { SettingsBreadcrumb } from "@/features/settings/components/SettingsBreadcrumb"
import { useAuth } from "@/hooks/useAuth"

const CARD_CLASS =
  "flex w-full flex-col gap-3.5 rounded-[10px] border border-border bg-card px-5 py-4.5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]"
const LABEL_CLASS = "text-[13px] font-normal text-muted-foreground"

const nameSchema = z.object({
  name: z.string().trim().min(1, "名前を入力してください"),
})
type NameFormValues = z.infer<typeof nameSchema>

type EmailFormValues = { email: string; currentPassword: string }

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "現在のパスワードを入力してください"),
    newPassword: z.string().min(8, "8文字以上で入力してください"),
    confirmPassword: z.string().min(1, "もう一度入力してください"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "新しいパスワードが一致しません",
    path: ["confirmPassword"],
  })
type PasswordFormValues = z.infer<typeof passwordSchema>

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-xs text-destructive">{message}</p> : null
}

export function AccountSettings() {
  const navigate = useNavigate()
  const { user, hasPasswordProvider, signOut, updateDisplayName, changeEmail, changePassword } = useAuth()
  const displayName = getDisplayName(user)
  const email = user?.email ?? ""
  const [renameOpen, setRenameOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [renameError, setRenameError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  // Googleログインのみのアカウントは再認証にパスワードを使わないので、入力を求めない
  const emailSchema = useMemo(
    () =>
      z
        .object({
          email: z
            .string()
            .min(1, "メールアドレスを入力してください")
            .email("メールアドレスの形式が正しくありません"),
          currentPassword: z.string(),
        })
        .superRefine((values, ctx) => {
          if (hasPasswordProvider && values.currentPassword.length === 0) {
            ctx.addIssue({
              code: "custom",
              path: ["currentPassword"],
              message: "現在のパスワードを入力してください",
            })
          }
        }),
    [hasPasswordProvider],
  )

  const nameForm = useForm<NameFormValues>({
    resolver: zodResolver(nameSchema),
    values: { name: displayName },
  })
  const emailForm = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "", currentPassword: "" },
  })
  const passwordForm = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema) })

  const onRenameSubmit = nameForm.handleSubmit(async ({ name }) => {
    setRenameError(null)
    try {
      await updateDisplayName(name)
      setRenameOpen(false)
      toast("名前を変更しました")
    } catch (error) {
      setRenameError(getAuthErrorMessage(error))
    }
  })

  const onEmailSubmit = emailForm.handleSubmit(async ({ email: newEmail, currentPassword }) => {
    setEmailError(null)
    try {
      await changeEmail(newEmail, currentPassword)
      emailForm.reset()
      toast.success("確認メールを送信しました。メール内のリンクを開くと変更が完了します。")
    } catch (error) {
      setEmailError(getAuthErrorMessage(error))
    }
  })

  const onPasswordSubmit = passwordForm.handleSubmit(async ({ currentPassword, newPassword }) => {
    setPasswordError(null)
    try {
      await changePassword(currentPassword, newPassword)
      passwordForm.reset()
      toast.success("パスワードを変更しました")
    } catch (error) {
      setPasswordError(getAuthErrorMessage(error))
    }
  })

  const handleLogout = async () => {
    setLogoutOpen(false)
    await signOut()
    navigate("/login")
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <SettingsBreadcrumb current="アカウント" />

      <h1 className="font-serif text-xl text-heading md:text-[26px]">アカウント設定</h1>

      <section className="flex w-full flex-wrap items-center gap-4 rounded-[10px] border border-border bg-card px-5 py-4.5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-light">
          <span className="text-lg font-medium text-primary-deep">{displayName.slice(0, 1)}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="break-words text-base font-medium text-foreground">{displayName}</p>
          <p className="break-words text-[13px] text-muted-foreground">{email}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => setRenameOpen(true)}>
          名前を変更
        </Button>
      </section>

      <section className={CARD_CLASS}>
        <h2 className="text-[15px] font-medium text-foreground">メールアドレスの変更</h2>
        <p className="text-[13px] text-muted-foreground">
          新しいアドレスに確認メールを送ります。メール内のリンクを開くと変更が完了します。
        </p>
        <form onSubmit={onEmailSubmit} className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
          <div className="flex w-full flex-col gap-1.5 md:max-w-[320px]">
            <Label htmlFor="new-email" className={LABEL_CLASS}>
              新しいメールアドレス
            </Label>
            <Input id="new-email" type="email" placeholder="new@example.com" autoComplete="email" {...emailForm.register("email")} />
            <FieldError message={emailForm.formState.errors.email?.message} />
          </div>
          {hasPasswordProvider && (
            <div className="flex w-full flex-col gap-1.5 md:max-w-[240px]">
              <Label htmlFor="email-current-password" className={LABEL_CLASS}>
                現在のパスワード
              </Label>
              <Input
                id="email-current-password"
                type="password"
                autoComplete="current-password"
                {...emailForm.register("currentPassword")}
              />
              <FieldError message={emailForm.formState.errors.currentPassword?.message} />
            </div>
          )}
          <Button
            type="submit"
            variant="outline"
            disabled={emailForm.formState.isSubmitting}
            className="w-full md:w-auto md:shrink-0"
          >
            確認メールを送る
          </Button>
          {emailError && <p className="w-full text-xs text-destructive">{emailError}</p>}
        </form>
      </section>

      <section className={CARD_CLASS}>
        <h2 className="text-[15px] font-medium text-foreground">パスワードの変更</h2>
        {hasPasswordProvider ? (
          <form onSubmit={onPasswordSubmit} className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
            <div className="flex w-full flex-col gap-1.5 md:max-w-[240px]">
              <Label htmlFor="current-password" className={LABEL_CLASS}>
                現在のパスワード
              </Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                {...passwordForm.register("currentPassword")}
              />
              <FieldError message={passwordForm.formState.errors.currentPassword?.message} />
            </div>
            <div className="flex w-full flex-col gap-1.5 md:max-w-[240px]">
              <Label htmlFor="new-password" className={LABEL_CLASS}>
                新しいパスワード
              </Label>
              <Input
                id="new-password"
                type="password"
                placeholder="8文字以上"
                autoComplete="new-password"
                {...passwordForm.register("newPassword")}
              />
              <FieldError message={passwordForm.formState.errors.newPassword?.message} />
            </div>
            <div className="flex w-full flex-col gap-1.5 md:max-w-[240px]">
              <Label htmlFor="confirm-password" className={LABEL_CLASS}>
                新しいパスワード（確認）
              </Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="もう一度入力"
                autoComplete="new-password"
                {...passwordForm.register("confirmPassword")}
              />
              <FieldError message={passwordForm.formState.errors.confirmPassword?.message} />
            </div>
            <Button
              type="submit"
              disabled={passwordForm.formState.isSubmitting}
              className="w-full bg-primary-deep text-primary-foreground hover:bg-primary-deep/90 md:w-auto md:shrink-0"
            >
              変更する
            </Button>
            {passwordError && <p className="w-full text-xs text-destructive">{passwordError}</p>}
          </form>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            Googleアカウントでログインしているため、パスワードはGoogle側で管理されます。
          </p>
        )}
      </section>

      <section className="flex w-full flex-wrap items-center gap-4 rounded-[10px] border border-border bg-card px-5 py-4.5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
        <div className="flex min-w-[220px] flex-1 flex-col gap-1">
          <p className="text-sm text-foreground">ログアウト</p>
          <p className="text-[13px] text-muted-foreground">この端末からログアウトします。データは保存されたままです</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0 border-destructive text-destructive hover:bg-destructive/10"
          onClick={() => setLogoutOpen(true)}
        >
          ログアウト
        </Button>
      </section>

      <Dialog
        open={renameOpen}
        onOpenChange={(open) => {
          setRenameOpen(open)
          if (!open) setRenameError(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>名前を変更</DialogTitle>
            <DialogDescription>表示される名前を変更します。</DialogDescription>
          </DialogHeader>
          <form onSubmit={onRenameSubmit} className="flex flex-col gap-1.5">
            <Label htmlFor="rename-input" className={LABEL_CLASS}>
              名前
            </Label>
            <Input id="rename-input" autoFocus {...nameForm.register("name")} />
            <FieldError message={nameForm.formState.errors.name?.message} />
            {renameError && <p className="text-xs text-destructive">{renameError}</p>}
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRenameOpen(false)}>
              キャンセル
            </Button>
            <Button type="button" onClick={onRenameSubmit} disabled={nameForm.formState.isSubmitting}>
              保存する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ログアウトしますか？</DialogTitle>
            <DialogDescription>この端末からログアウトします。データは保存されたままです。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLogoutOpen(false)}>
              キャンセル
            </Button>
            <Button type="button" variant="destructive" onClick={handleLogout}>
              ログアウト
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
