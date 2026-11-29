import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Check, Eye, EyeOff, Mail, Moon, Sun, X } from "lucide-react"
import Store from "@/components/store"
import { emailRedirect, supabase } from "@/lib/supabase"

const themeKey = "clothing-practice-theme"

function initialDarkMode() {
  try {
    const saved = localStorage.getItem(themeKey)
    if (saved === "dark" || saved === "light") return saved === "dark"
  } catch {
    // Use the device preference when storage is unavailable.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
}

export default function App() {
  const [dark, setDark] = useState(initialDarkMode)
  const loginDialog = useRef<HTMLDialogElement>(null)
  const [shopNavHost, setShopNavHost] = useState<HTMLDivElement | null>(null)
  const [account, setAccount] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [pendingEmail, setPendingEmail] = useState("")
  const [checking, setChecking] = useState(Boolean(supabase))
  const [showRedirect, setShowRedirect] = useState(Boolean(emailRedirect))
  const [verified, setVerified] = useState(false)
  const confirmationDialog = useRef<HTMLDialogElement>(null)
  const confirmed = showRedirect && !checking && emailRedirect === "signup" && verified

  useEffect(() => {
    if (confirmed) confirmationDialog.current?.showModal()
  }, [confirmed])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setShowRedirect(false)
        setError("")
        setNotice("")
        window.location.replace("#top")
        window.scrollTo(0, 0)
      }
      setAccount(session?.user.email ?? null)
      setUserId(session?.user.id ?? null)
      setVerified(Boolean(session?.user.email_confirmed_at))
      if (session && loginDialog.current?.open) {
        setError("")
        setNotice("")
        loginDialog.current.close()
      }
      setChecking(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  async function submitAccount(action: "login" | "register" | "logout" | "resend", form?: HTMLFormElement) {
    if (!supabase) return
    setBusy(true)
    setError("")
    setNotice("")
    try {
      if (action === "resend") {
        const { error } = await supabase.auth.resend({ type: "signup", email: pendingEmail, options: { emailRedirectTo: window.location.origin } })
        if (error) setError(error.message)
        else {
          setNotice(`Check ${pendingEmail} and open the newest confirmation email.`)
          setPendingEmail("")
        }
        return
      }
      setPendingEmail("")
      if (action === "logout") {
        const { error } = await supabase.auth.signOut({ scope: "local" })
        if (error) setError(error.message)
        else setShowRedirect(false)
        return
      }
      if (!form) return
      const fields = new FormData(form)
      const credentials = { email: String(fields.get("email")).trim(), password: String(fields.get("password")) }
      const { data, error } = action === "register"
        ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: window.location.origin } })
        : await supabase.auth.signInWithPassword(credentials)
      const existingAccount = action === "register" && (
        error?.code === "user_already_exists" || error?.code === "email_exists" ||
        (!error && !data.session && data.user?.identities?.length === 0)
      )
      if (existingAccount || (!error && action === "register" && !data.session)) {
        setNotice(existingAccount
          ? "An account already exists with this email. Sign in with your password."
          : `Check ${credentials.email} for the confirmation link. Open it to verify your account.`)
        setRegister(false)
        setVisible(false)
        const passwordInput = form.elements.namedItem("password") as HTMLInputElement
        passwordInput.value = ""
        passwordInput.focus()
        return
      }
      if (error) {
        if (error.code === "email_not_confirmed") setPendingEmail(credentials.email)
        setError(error.code === "email_not_confirmed"
          ? "Verify your email to sign in. Open the confirmation link in your inbox or spam folder."
          : error.message)
        return
      }
      loginDialog.current?.close()
    } catch {
      setError("Could not reach the account service. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.style.colorScheme = dark ? "dark" : "light"
  }, [dark])

  function toggleTheme() {
    setDark(!dark)
    try {
      localStorage.setItem(themeKey, dark ? "light" : "dark")
    } catch {
      // The selection still applies for this visit.
    }
  }

  const ModeIcon = dark ? Sun : Moon
  return (
    <div id="top" className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background shadow-sm">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:px-8">
          <a href="#top" className="inline-flex min-h-11 items-center rounded-sm bg-[#111111] px-3 py-2">
            <img src="/result-wordmark.svg" alt="RESULT" width="164" height="28" className="h-auto w-32 sm:w-40" />
          </a>
          <div className="flex flex-wrap items-center gap-3 text-sm sm:gap-6">
            <a href="#collection" className="py-2 hover:underline">Collection</a>
            <button type="button" onClick={toggleTheme} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 font-medium hover:bg-muted">
              <ModeIcon aria-hidden="true" size={16} />
              {dark ? "Light mode" : "Dark mode"}
            </button>
            <button type="button" disabled={busy || checking} aria-haspopup={account ? undefined : "dialog"}
              onClick={() => {
                if (account) { void submitAccount("logout"); return }
                setError("")
                setNotice("")
                setRegister(false)
                loginDialog.current?.showModal()
              }}
              className="min-h-11 cursor-pointer rounded-full bg-primary px-4 font-medium text-primary-foreground">
              {account ? "Log out" : "Log in"}
            </button>
          </div>
        </nav>
        <div ref={setShopNavHost} />
      </header>
      {confirmed && (
        <dialog ref={confirmationDialog} aria-labelledby="confirmed-title" aria-describedby="confirmed-message"
          onClose={() => setShowRedirect(false)}
          className="fixed inset-0 m-auto w-[min(24rem,92vw)] rounded-2xl border bg-card p-8 text-center text-card-foreground shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-[#111111] text-white">
            <Check size={28} aria-hidden="true" />
          </div>
          <h2 id="confirmed-title" className="mt-5 text-3xl font-semibold tracking-tight">Email confirmed</h2>
          <p id="confirmed-message" className="mt-2 text-muted-foreground">You’re signed in to RESULT.</p>
          <form method="dialog" className="mt-6">
            <button className="min-h-12 w-full cursor-pointer rounded-full bg-primary font-semibold text-primary-foreground">Done</button>
          </form>
        </dialog>
      )}
      {showRedirect && !checking && !confirmed && (
        <div role="status" className="flex items-center justify-center gap-4 border-b bg-muted px-4 py-3 text-sm">
          <p>{emailRedirect === "expired"
            ? "This confirmation link has expired or was already used. Try signing in, or open the newest email."
            : "This link could not complete sign-in. Try signing in to check your account, then use the newest confirmation email if needed."}</p>
          <button type="button" aria-label="Dismiss confirmation message" onClick={() => setShowRedirect(false)} className="p-2"><X size={18} /></button>
        </div>
      )}
      {account && error && <p role="alert" className="px-4 py-2 text-right">{error}</p>}
      <dialog ref={loginDialog} aria-labelledby="login-title"
        onCancel={event => { if (busy) event.preventDefault() }}
        onClose={() => { loginDialog.current?.querySelector("form")?.reset(); setVisible(false); setPendingEmail("") }}
        className="fixed inset-0 m-auto max-h-[90svh] w-[min(46rem,92vw)] overflow-y-auto rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm">
        <div className="relative grid sm:grid-cols-[0.85fr_1.15fr]">
          <div className="flex min-h-36 items-center justify-center bg-[#e5e5e5] p-5 text-[#171717] dark:bg-[#151515] dark:text-[#ffffff] sm:min-h-96">
            <div className="bg-[#111111] p-1 text-white">
              <div className="flex flex-col items-center gap-2 border border-dashed border-current/60 px-7 py-3 sm:px-9 sm:py-5">
                <img src="/result-mark.png" alt="" width="88" height="88" className="size-16 brightness-0 invert sm:size-24" />
                <span className="result-wordmark text-2xl">RESULT</span>
              </div>
            </div>
          </div>
          <button type="button" disabled={busy} aria-label="Close sign-in popup" onClick={() => loginDialog.current?.close()}
            className="absolute right-2 top-2 grid size-11 cursor-pointer place-items-center rounded-full bg-card text-card-foreground hover:bg-muted">
            <X aria-hidden="true" size={19} />
          </button>
          <div className="flex flex-col justify-center px-6 py-8 sm:px-9 sm:py-14">
            <h2 id="login-title" className="text-4xl font-semibold tracking-tight">{register ? "Create account" : "Sign in"}</h2>
            <form className="mt-7 grid gap-5" onSubmit={event => {
              event.preventDefault()
              void submitAccount(register ? "register" : "login", event.currentTarget)
            }}>
              <label className="grid gap-2 text-sm font-medium">Email address
                <span className="flex items-center gap-3 rounded-lg border bg-muted/50 px-3">
                  <Mail aria-hidden="true" size={17} className="text-muted-foreground" />
                  <input type="email" name="email" autoComplete="username" required maxLength={254} placeholder="you@example.com" onChange={() => { setPendingEmail(""); setError(""); setNotice("") }} className="min-w-0 flex-1 bg-transparent py-3 font-normal" />
                </span>
              </label>
              <div className="grid gap-2 text-sm font-medium">
                <label htmlFor="account-password">Password</label>
                <div className="flex items-center rounded-lg border bg-muted/50 pl-3">
                  <input id="account-password" name="password" type={visible ? "text" : "password"}
                    autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : 1} maxLength={128}
                    aria-describedby={register ? "password-hint" : undefined}
                    className="min-w-0 flex-1 bg-transparent py-3 font-normal" />
                  <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)} className="grid size-11 place-items-center text-muted-foreground">
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {register && <p id="password-hint" className="font-normal text-muted-foreground">Use at least 8 characters.</p>}
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              {pendingEmail && <button type="button" disabled={busy} onClick={() => void submitAccount("resend")} className="justify-self-start text-sm underline underline-offset-4">Resend confirmation email</button>}
              {notice && <p role="status" className="text-sm">{notice}</p>}
              {!supabase && <p role="status" className="text-sm text-muted-foreground">Sign-in will be available once the Supabase project is connected.</p>}
              <button type="submit" disabled={busy || !supabase} className="min-h-12 cursor-pointer rounded-full bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
            </form>
            <button type="button" disabled={busy} onClick={() => { setRegister(!register); setVisible(false); setError(""); setNotice(""); setPendingEmail("") }}
              className="mt-4 self-center rounded px-2 py-1 text-sm underline underline-offset-4">
              {register ? "Already registered? Sign in" : "Create an account"}
            </button>
          </div>
        </div>
      </dialog>
      <Store key={userId ?? "visitor"} userId={userId} navHost={shopNavHost} signIn={() => {
        setError("")
        setNotice("")
        setRegister(false)
        loginDialog.current?.showModal()
      }} />
      <footer className="border-t border-[#c41230] bg-[#111111] text-[#ffffff] dark:bg-[#090909]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-5 px-6 py-9 sm:px-10">
          <a href="#top" className="inline-flex items-center gap-1">
            <img src="/result-mark.png" alt="" width="36" height="36" className="brightness-0 invert" />
            <span className="result-wordmark text-2xl">RESULT</span>
          </a>
          <nav aria-label="Footer navigation" className="flex gap-6 text-sm">
            <a href="#shop" className="py-2 hover:underline">Shop</a>
            <a href="#top" className="py-2 hover:underline">Home</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
