import { useEffect } from "react"
import { useNavigate } from "react-router-dom"

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"])

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return EDITABLE_TAGS.has(target.tagName) || target.isContentEditable
}

// キーボードショートカット: n = 新しいタスク、/ = 検索。入力中やダイアログ表示中は反応しない
export function useGlobalShortcuts() {
  const navigate = useNavigate()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return
      if (isTyping(event.target)) return
      if (document.querySelector('[role="dialog"]')) return

      if (event.key === "n") {
        event.preventDefault()
        navigate("/tasks?new=1")
      } else if (event.key === "/") {
        event.preventDefault()
        const input = document.querySelector<HTMLInputElement>("[data-search-input]")
        if (input && input.offsetParent !== null) {
          input.focus()
        } else {
          document.querySelector<HTMLButtonElement>("[data-search-button]")?.click()
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [navigate])
}
