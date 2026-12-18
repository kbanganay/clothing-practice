import { shake } from "@/lib/form-feedback"
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

const readBanner = () => supabase?.from("store_banner").select("message").eq("id",1).single()

export function AnnouncementBanner() {
  const [message,setMessage] = useState("")
  useEffect(() => {
    let version = 0
    async function refresh() {
      const current = ++version
      const result = await readBanner()
      if (current === version && result?.data) setMessage(result.data.message)
    }
    void refresh()
    window.addEventListener("banner-published", refresh)
    window.addEventListener("focus", refresh)
    return () => {
      version++
      window.removeEventListener("banner-published", refresh)
      window.removeEventListener("focus", refresh)
    }
  }, [])
  if (!message) return null
  return <aside aria-label="Store announcement" className="announcement">
    <span className="sr-only">{message}</span>
    <div className="announcement-track" aria-hidden="true">{[0,1].map(group =>
      <div key={group} className="announcement-group">{[0,1,2,3].map(i=><span key={i}>{message}</span>)}</div>
    )}</div>
  </aside>
}

export function BannerEditor() {
  const [original,setOriginal] = useState<string | null>(null)
  const [draft,setDraft] = useState("")
  const [status,setStatus] = useState("")
  const [busy,setBusy] = useState(false)
  useEffect(() => {
    let active = true
    async function load() {
      const result = await readBanner()
      if (!active) return
      if (!result?.data) { setStatus("Could not load the announcement. Check the banner migration and refresh."); return }
      setOriginal(result.data.message); setDraft(result.data.message)
    }
    void load()
    return () => { active=false }
  }, [])
  async function save(form: HTMLFormElement) {
    if (!supabase || busy || original === null) return
    setBusy(true)
    try {
      const value=draft.trim()
      const result=await supabase.from("store_banner").update({message:value}).eq("id",1).eq("message",original).select("message").single()
      if(result.error) throw result.error
      setOriginal(value);setDraft(value);setStatus(value ? "Announcement published." : "Banner hidden.")
      window.dispatchEvent(new Event("banner-published"))
    } catch { shake(form.querySelector("button")); setStatus("Could not publish. Refresh to check the latest announcement and try again.") }
    finally {setBusy(false)}
  }
  return <details className="rounded-xl border bg-card p-4">
    <summary className="cursor-pointer font-semibold">Announcement banner</summary>
    <form className="mt-4 grid gap-3" onSubmit={event=>{event.preventDefault();void save(event.currentTarget)}}>
      <label className="grid gap-1 text-sm">Banner message<input value={draft} disabled={original===null || busy} onChange={e=>{setDraft(e.target.value);setStatus("")}} maxLength={240} className="rounded-lg border bg-background px-3 py-2" /></label>
      <small>Publish an empty message to hide the banner.</small>
      <button disabled={busy || original===null || draft.trim()===original} className="justify-self-start rounded-full bg-neutral-800 px-4 py-2 text-sm text-primary-foreground disabled:opacity-40">Publish banner</button>
      {status && <p role="status" className="text-sm">{status}</p>}
    </form>
  </details>
}
