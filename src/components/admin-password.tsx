import { invalidField, shake } from "@/lib/form-feedback"
import { useState, type FormEvent } from "react"
import { Eye, EyeOff, KeyRound } from "lucide-react"
import { supabase } from "@/lib/supabase"

const fields = [
  ["current", "Current password"],
  ["next", "New password"],
  ["confirm", "Confirm new password"],
] as const

export default function AdminPassword() {
  const [busy, setBusy] = useState(false)
  const [visible, setVisible] = useState("")
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const form = event.currentTarget
    const values = new FormData(form)
    const current = String(values.get("current"))
    const password = String(values.get("next"))
    const fail = (message: string, name?: string) => {
      const field = name ? form.querySelector<HTMLInputElement>('[name="' + name + '"]') : null
      if (field) {
        invalidField(field)
        requestAnimationFrame(() => field.focus())
      } else shake(form.querySelector('button[type="submit"]'))
      setError(message)
    }
    setSaved(false)
    setVisible("")
    if (current === password) return fail("Choose a different new password.", "next")
    if (password !== values.get("confirm")) return fail("The new passwords don’t match.", "confirm")
    setBusy(true)
    setError("")
    try {
      const result = await supabase.auth.updateUser({ current_password: current, password })
      if (result.error) {
        const code = result.error.code
        if (code === "weak_password") return fail(result.error.message, "next")
        if (code === "reauthentication_needed" || result.error.status === 401)
          return fail("Sign out and sign back in before changing your password.")
        if (result.error.status === 429) return fail("Too many attempts. Please wait and try again.")
        return fail("Couldn’t update your password. Check your current password and try again.", "current")
      }
      form.reset()
      setSaved(true)
    } catch {
      fail("Couldn’t confirm the update. Check your connection.")
    } finally {
      setBusy(false)
    }
  }

  return <details className="rounded-xl border bg-card p-4" onToggle={event => {
    if (!event.currentTarget.open) {
      event.currentTarget.querySelector("form")?.reset()
      setVisible("")
      setError("")
      setSaved(false)
    }
  }}>
    <summary className="cursor-pointer font-semibold"><KeyRound className="mx-2 inline text-yellow-300" size={17}/>Change password</summary>
    <form className="mt-4 grid max-w-lg gap-4" onSubmit={submit}
      onInvalid={event => {
        event.preventDefault()
        const field = event.target as HTMLInputElement
        if (field === event.currentTarget.querySelector(":invalid")) {
          setSaved(false)
          setError(field.validity.valueMissing ? "Fill in the highlighted fields." : "Use at least 8 characters for your new password.")
          field.focus()
        }
      }}
      onInput={()=>{setError("");setSaved(false)}}>
      <p className="text-sm text-neutral-400">Change your own admin password. Use at least 8 characters.</p>
      {fields.map(([name,label])=><div key={name}>
        <label htmlFor={"admin-"+name} className="text-sm font-medium">{label}</label>
        <div data-input-bar className="relative mt-1 rounded-md">
          <input id={"admin-"+name} name={name} required disabled={busy} maxLength={128}
            minLength={name==="current" ? 1 : 8} autoComplete={name==="current" ? "current-password" : "new-password"}
            type={visible===name ? "text" : "password"} className="h-11 w-full rounded-lg border bg-background pl-3 pr-12"/>
          <button type="button" disabled={busy} aria-label={(visible===name ? "Hide " : "Show ")+label.toLowerCase()}
            className="absolute inset-y-0 right-0 grid size-11 place-items-center text-neutral-300"
            onClick={()=>setVisible(visible===name ? "" : name)}>
            {visible===name ? <EyeOff size={18}/> : <Eye size={18}/>}
          </button>
        </div>
      </div>)}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {saved && <p role="status" className="text-sm text-green-300">Your password has been updated.</p>}
      <button type="submit" disabled={busy || !supabase} className="justify-self-start min-h-11 rounded-full bg-yellow-300 px-4 font-semibold text-black disabled:opacity-50">
        {busy ? "Updating…" : "Update password"}
      </button>
    </form>
  </details>
}
