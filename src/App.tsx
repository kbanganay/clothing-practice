import { useLayoutEffect, useRef, useState } from "react"
import { Moon, Sun } from "lucide-react"
import ClothingRailHeroDemo from "@/components/demo"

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
  const [demoSignedIn, setDemoSignedIn] = useState(false)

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
      <header className="border-b bg-background">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:px-8">
          <a href="#top" className="py-2 font-semibold tracking-tight">Clothing Practice</a>
          <div className="flex flex-wrap items-center gap-3 text-sm sm:gap-6">
            <a href="#collection" className="py-2 hover:underline">Collection</a>
            <button type="button" onClick={toggleTheme} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 font-medium hover:bg-muted">
              <ModeIcon aria-hidden="true" size={16} />
              {dark ? "Light mode" : "Dark mode"}
            </button>
            <button type="button" aria-haspopup={demoSignedIn ? undefined : "dialog"}
              onClick={() => demoSignedIn ? setDemoSignedIn(false) : loginDialog.current?.showModal()}
              className="min-h-11 cursor-pointer rounded-full bg-primary px-4 font-medium text-primary-foreground">
              {demoSignedIn ? "Log out" : "Log in"}
            </button>
          </div>
        </nav>
      </header>
      <dialog ref={loginDialog} aria-labelledby="demo-login-title"
        className="fixed inset-0 m-auto w-[min(24rem,92vw)] rounded-2xl border bg-card p-6 text-card-foreground shadow-xl backdrop:bg-black/50">
        <h2 id="demo-login-title" className="text-xl font-semibold">Demo login</h2>
        <p className="mt-2 text-sm text-muted-foreground">Use the sample account to try signing in.</p>
        <form method="dialog" className="mt-5 grid gap-4" onSubmit={() => setDemoSignedIn(true)}>
          <label className="grid gap-1 text-sm">Email
            <input type="email" readOnly value="guest@example.com" className="rounded-lg border bg-muted px-3 py-2" />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => loginDialog.current?.close()} className="cursor-pointer rounded-full border px-4 py-2">Cancel</button>
            <button type="submit" className="cursor-pointer rounded-full bg-primary px-4 py-2 text-primary-foreground">Log in</button>
          </div>
        </form>
      </dialog>
      <ClothingRailHeroDemo />
    </div>
  )
}
