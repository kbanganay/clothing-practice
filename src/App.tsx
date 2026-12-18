import { clearField, invalidField as markInvalid, shake } from "@/lib/form-feedback"
import { Website, useWebsite } from "./components/website"
import { AnnouncementBanner } from "./components/store-banner"
import song from "./assets/37a9a002-120f-4e23-b684-e89cf274b81a.m4v?url"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowUp, LogOut, Check, Eye, EyeOff, Mail, Pause, Play, X } from "lucide-react"
import Store from "@/components/store"
import { emailRedirect, supabase } from "@/lib/supabase"

import ChromeLogo from './components/chrome-logo'

export default function App() {
  const [atTop, setAtTop] = useState(() => window.scrollY <= 1)
  useEffect(() => {
    const update = () => setAtTop(window.scrollY <= 1)
    window.addEventListener("scroll", update, { passive: true })
    update()
    return () => window.removeEventListener("scroll", update)
  }, [])
  const [emailQuery, setEmailQuery] = useState<string | null>(null)
  const [recentEmail, setRecentEmail] = useState(() => {
    try { return localStorage.getItem("result:last-email") ?? "" } catch { return "" }
  })
  function rememberEmail(email: string) {
    setRecentEmail(email)
    try {
      if (email) localStorage.setItem("result:last-email", email)
      else localStorage.removeItem("result:last-email")
    } catch { /* Private browsing may restrict storage. */ }
  }
  const loginDialog = useRef<HTMLDialogElement>(null)
  const logoutDialog = useRef<HTMLDialogElement>(null)
  const [mainLinks, setMainLinks] = useState<HTMLDivElement | null>(null)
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
        logoutDialog.current?.close()
        setShowRedirect(false)
        setError("")
        setNotice("")
        window.location.replace("#top")
        window.scrollTo(0, 0)
      }
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session?.user.email) rememberEmail(session.user.email)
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

  const [invalidField, setInvalidField] = useState<"email" | "password" | "both" | null>(null)
  function stopShake(form: HTMLFormElement) {
    form.getAnimations({ subtree: true }).filter(animation => animation.id === "field-shake").forEach(animation => animation.cancel())
  }
  function fieldError(form: HTMLFormElement, field: "email" | "password" | "both", message: string) {
    stopShake(form)
    setInvalidField(field)
    setError(message)
    setNotice("")
    const inputs = form.querySelectorAll<HTMLInputElement>(field === "both" ? "input" : 'input[name="' + field + '"]')
    if (field !== "both") inputs[0]?.focus()
    inputs.forEach(input => shake(input.closest(".auth-field")))
  }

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
        if (error.code === "invalid_credentials") return fieldError(form, "both", "Check your email and password and try again.")
        if (error.code === "weak_password") return fieldError(form, "password", error.message)
        if (error.code === "email_address_invalid") return fieldError(form, "email", error.message)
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

  const [canScroll, setCanScroll] = useState(false)
  const website = useWebsite()
  const footer = useRef<HTMLElement>(null)
  const player = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [musicError, setMusicError] = useState("")
  const musicLabel = (playing ? "Pause" : "Play") + " 200 for Lunch by Gunna"
  useLayoutEffect(() => {
    const element = footer.current
    if (!element) return
    const measure = () => {
      element.parentElement?.style.setProperty("--footer-height", element.offsetHeight + "px")
      const root = document.documentElement
      setCanScroll(root.scrollHeight > root.clientHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(document.body)
    window.addEventListener("resize", measure)
    return () => { observer.disconnect(); window.removeEventListener("resize", measure) }
  }, [])
  return (
    <Website.Provider value={website}>
    <div id="top"
      onInvalidCapture={event => markInvalid(event.target as Element)}
      onInputCapture={event => clearField(event.target as Element)}
      onSubmitCapture={event => (event.target as HTMLFormElement).querySelectorAll('[aria-invalid=true]').forEach(clearField)}
      onResetCapture={event => (event.target as HTMLFormElement).querySelectorAll('[aria-invalid="true"]').forEach(clearField)}
      className="flex min-h-svh flex-col">
      <AnnouncementBanner />
      <header data-at-top={atTop} className="store-header sticky top-0 z-40">
        <nav aria-label="Main navigation" className="result-nav mx-auto max-w-screen-2xl px-3 sm:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium leading-tight">
            <div ref={setMainLinks} className="contents" />
          </div>
          <div className="nav-logo-slot"><ChromeLogo /></div>
          <div className="result-controls flex items-center justify-end text-sm">
            <div ref={setShopNavHost} className="contents" />
            <button type="button" disabled={busy || checking} aria-haspopup="dialog"
              onClick={() => {
                if (account) { setError(""); logoutDialog.current?.showModal(); return }
                setError("")
                setNotice("")
                setRegister(false)
                loginDialog.current?.showModal()
              }}
              title={account ? "Log out" : undefined}
              className={account ? "account-icon account-exit" : "inline-flex min-h-11 min-w-8 items-center justify-center cursor-pointer px-1 sm:px-4 font-medium link-hover"}>
              {account ? <><LogOut size={19} strokeWidth={1.8} aria-hidden="true" /><span className="sr-only">Log out</span></> : "Log in"}
            </button>
          </div>
        </nav>
      </header>
      {confirmed && (
        <dialog ref={confirmationDialog} aria-labelledby="confirmed-title" aria-describedby="confirmed-message"
          onClose={() => setShowRedirect(false)}
          className="fixed inset-0 m-auto w-[min(24rem,92vw)] rounded-2xl border bg-card p-8 text-center text-card-foreground shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-[#111111] text-white">
            <Check size={28} aria-hidden="true" />
          </div>
          <h2 id="confirmed-title" className="mt-5 text-3xl font-semibold tracking-tight">Email confirmed</h2>
          <p id="confirmed-message" className="mt-2 text-muted-foreground">You’re signed in to <span className="result-wordmark">RESULT</span>.</p>
          <form method="dialog" className="mt-6">
            <button className="min-h-12 px-6 cursor-pointer rounded-full bg-neutral-800 font-semibold text-primary-foreground">Done</button>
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
      <dialog ref={logoutDialog} aria-labelledby="logout-title" aria-describedby="logout-copy"
        onCancel={event => { if (busy) event.preventDefault() }}
        className="logout-sheet fixed inset-0 m-auto w-[min(23rem,92vw)] rounded-2xl border border-white/10 px-5 pb-5 pt-7 text-center text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
        <div className="result-wordmark text-lg leading-none text-[#ffdf00]">RESULT</div>
        <h2 id="logout-title" className="mt-4 text-2xl font-semibold tracking-tight">Log out?</h2>
        <p id="logout-copy" className="mt-1 text-sm text-neutral-400">You'll return to the home page.</p>
        {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
        <div className="mt-6 grid grid-cols-2 gap-2.5 text-sm font-semibold">
          <button type="button" disabled={busy} onClick={() => logoutDialog.current?.close()}>Stay signed in</button>
          <button type="button" disabled={busy} onClick={() => void submitAccount("logout")} data-action="danger">
            <LogOut size={16} aria-hidden="true" />{busy ? "Logging out?" : "Log out"}
          </button>
        </div>
      </dialog>
      <dialog ref={loginDialog} aria-labelledby="login-title"
        onCancel={event => { if (busy) event.preventDefault() }}
        onClose={() => { setEmailQuery(null); setInvalidField(null); loginDialog.current?.querySelector("form")?.reset(); setVisible(false); setPendingEmail("") }}
        className="fixed inset-0 m-auto max-h-[90svh] w-[min(46rem,92vw)] overflow-y-auto rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm">
        <div className="relative grid sm:grid-cols-[0.85fr_1.15fr]">
          <div className="flex min-h-36 items-center justify-center bg-[#e5e5e5] p-5 text-[#171717] dark:bg-[#151515] dark:text-[#ffffff] sm:min-h-96">
            <div className="auth-emblem"><ChromeLogo /></div>
          </div>
          <button type="button" disabled={busy} aria-label="Close sign-in popup" onClick={() => loginDialog.current?.close()}
            className="absolute right-2 top-2 grid size-11 cursor-pointer place-items-center rounded-full bg-card text-card-foreground hover:bg-muted">
            <X aria-hidden="true" size={19} />
          </button>
          <div className="flex flex-col justify-center px-6 py-8 sm:px-9 sm:py-14">
            <h2 id="login-title" className="text-4xl font-semibold tracking-tight">{register ? "Create account" : "Sign in"}</h2>
            <form noValidate className="mt-7 grid min-w-0 grid-cols-1 gap-5" onInput={event => { stopShake(event.currentTarget); setInvalidField(null); setError("") }} onSubmit={event => {
              event.preventDefault()
              const form = event.currentTarget
              const email = form.elements.namedItem("email") as HTMLInputElement
              const password = form.elements.namedItem("password") as HTMLInputElement
              if (!email.value.trim()) return fieldError(form, "email", "Enter your email address.")
              if (!email.validity.valid) return fieldError(form, "email", "Enter a valid email address.")
              if (!password.value) return fieldError(form, "password", "Enter your password.")
              if (register && password.value.length < 8) return fieldError(form, "password", "Use at least 8 characters.")
              setInvalidField(null)
              void submitAccount(register ? "register" : "login", event.currentTarget)
            }}>
              <div className="min-w-0" onBlur={event=>{
                if (!event.currentTarget.contains(event.relatedTarget)) setEmailQuery(null)
              }} onKeyDown={event=>{
                const suggestion = event.currentTarget.querySelector<HTMLButtonElement>(".recent-login button")
                if (!suggestion) return
                if (event.key === "ArrowDown") {
                  event.preventDefault()
                  suggestion.focus()
                } else if (event.key === "Escape") {
                  event.preventDefault()
                  event.stopPropagation()
                  event.currentTarget.querySelector("input")?.focus()
                  setEmailQuery(null)
                }
              }}>
                <label className="grid gap-2 text-sm font-medium">Email address
                  <span className="auth-field flex items-center gap-3 rounded-lg border bg-muted/50 px-3">
                    <Mail aria-hidden="true" size={17} className="text-muted-foreground" />
                    <input type="email" name="email" aria-invalid={invalidField === "email" || invalidField === "both"} aria-errormessage="auth-error" autoComplete="username" required maxLength={254} placeholder="you@example.com" onFocus={e=>setEmailQuery(e.currentTarget.value.trim())} onClick={e=>setEmailQuery(e.currentTarget.value.trim())} onChange={e => { setEmailQuery(e.currentTarget.value.trim()); setPendingEmail(""); setError(""); setNotice("") }} className="min-w-0 flex-1 bg-transparent py-3 font-normal" />
                  </span>
                </label>
                {!register && recentEmail && emailQuery !== null && recentEmail.toLowerCase().startsWith(emailQuery.toLowerCase()) && <div className="recent-login" role="group" aria-label="Recent email" onMouseDown={e=>e.preventDefault()}>
                  <button type="button" disabled={busy} className="min-w-0 flex-1 px-3 py-2 text-left" onClick={event=>{
                    const form = event.currentTarget.form!
                    const email = form.elements.namedItem("email") as HTMLInputElement
                    const password = form.elements.namedItem("password") as HTMLInputElement
                    if (email.value !== recentEmail) password.value = ""
                    email.value = recentEmail
                    setEmailQuery(null)
                    setPendingEmail(""); setNotice(""); setError(""); setInvalidField(null)
                    password.focus()
                  }}>
                    <span className="block text-xs text-neutral-400">Last used on this device</span>
                    <span className="block truncate text-sm font-medium">{recentEmail}</span>
                  </button>
                  <button type="button" className="grid size-11 place-items-center" aria-label="Forget recent email" onClick={()=>{rememberEmail(""); setEmailQuery(null)}}><X size={16}/></button>
                </div>}
              </div>
              <div className="grid gap-2 text-sm font-medium">
                <label htmlFor="account-password">Password</label>
                <div className="auth-field flex items-center rounded-lg border bg-muted/50 pl-3">
                  <input id="account-password" name="password" aria-invalid={invalidField === "password" || invalidField === "both"} aria-errormessage="auth-error" type={visible ? "text" : "password"}
                    autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : 1} maxLength={128}
                    aria-describedby={register ? "password-hint" : undefined}
                    className="min-w-0 flex-1 bg-transparent py-3 font-normal" />
                  <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)} className="grid size-11 place-items-center text-muted-foreground">
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {register && <p id="password-hint" className="font-normal text-muted-foreground">Use at least 8 characters.</p>}
              </div>
              {error && <p id="auth-error" role="alert" className="text-sm text-[#ff8585]">{error}</p>}
              {pendingEmail && <button type="button" disabled={busy} onClick={() => void submitAccount("resend")} className="home-collection-link justify-self-start text-sm underline underline-offset-4">Resend confirmation email</button>}
              {notice && <p role="status" className="text-sm">{notice}</p>}
              {!supabase && <p role="status" className="text-sm text-muted-foreground">Sign-in will be available once the Supabase project is connected.</p>}
              <button type="submit" disabled={busy || !supabase} className="min-h-12 justify-self-center cursor-pointer rounded-full bg-neutral-800 px-8 font-semibold text-primary-foreground hover:bg-neutral-700 disabled:opacity-60">{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
            </form>
            <button type="button" disabled={busy} onClick={() => { setInvalidField(null); setRegister(!register); setVisible(false); setError(""); setNotice(""); setPendingEmail("") }}
              className="mt-4 self-center rounded px-2 py-1 text-sm underline underline-offset-4">
              {register ? "Already registered? Sign in" : "Create an account"}
            </button>
          </div>
        </div>
      </dialog>
      <Store email={account} key={userId ?? "visitor"} userId={userId} navHost={shopNavHost} mainLinks={mainLinks} signIn={() => {
        setError("")
        setNotice("")
        setRegister(false)
        loginDialog.current?.showModal()
      }} />
      <footer ref={footer} className="result-footer relative bg-transparent uppercase">
        <div className="mx-auto grid max-w-6xl items-center gap-y-2 py-9 md:grid-cols-[1fr_auto_1fr]">
          <a href="#top" aria-label="RESULT home" className="result-wordmark footer-wordmark">RESULT
          </a>
          <small className="justify-self-center text-center max-md:row-start-1">© {new Date().getFullYear()} <span className="result-wordmark">RESULT</span>. All rights reserved.</small>
          <button type="button" className="music-toggle" aria-label={musicLabel} title={musicLabel} onClick={() => {
            const audio = player.current
            if (!audio) return
            setMusicError("")
            if (!audio.paused) audio.pause()
            else {
              if (audio.error) audio.load()
              void audio.play().catch((error: unknown) => {
                if (error instanceof DOMException && error.name === "AbortError") return
                setMusicError("Music could not play. Press play to retry.")
              })
            }
          }}>{playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</button>
          {musicError && <span role="status" className="music-status">{musicError}</span>}
          <nav aria-label="Footer navigation" className="flex gap-6 text-sm">
            {canScroll && <button type="button" className="back-to-top" aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"})}><ArrowUp size={21} aria-hidden="true" /></button>}
          </nav>
        </div>
        <audio ref={player} src={song} loop preload="none" onPlay={() => {setMusicError(""); setPlaying(true)}} onPause={() => setPlaying(false)} />
      </footer>
    </div>
    </Website.Provider>
  )
}
