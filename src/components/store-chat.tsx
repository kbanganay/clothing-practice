import { shake } from "@/lib/form-feedback"
import ShoppingHelper from "./shopping-helper"
import type { ShopperItem } from "@/lib/shopping-helper"
import { useEffect, useRef, useState } from "react"
import { ArrowUp, ArrowLeft, Maximize2, MessageCircle, Minimize2, Minus } from "lucide-react"
import { supabase } from "@/lib/supabase"

type Message = { id: string; body: string; sender_id: string | null; created_at: string }
type Thread = { customer_id: string; preview: string; sent_at: string }

function useFeed<T>(load: (signal: AbortSignal) => PromiseLike<{ data: T[] | null; error: unknown }>, key: string, revision = 0) {
  const [rows, setRows] = useState<T[]>([])
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const latest = useRef(load)
  latest.current = load
  useEffect(() => {
    const controller = new AbortController()
    let timer: number
    async function refresh() {
      try {
        const result = await latest.current(controller.signal)
        if (controller.signal.aborted) return
        setError(Boolean(result.error))
        if (result.data) setRows(result.data)
      } catch { if (!controller.signal.aborted) setError(true) }
      if (!controller.signal.aborted) {
        setLoading(false)
        timer = window.setTimeout(refresh, 3000)
      }
    }
    void refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [key, revision])
  return { rows, error, loading }
}

export function useUnreadCounts() {
  const { rows } = useFeed<{customer_id:string; unread:number}>(signal =>
    supabase!.rpc("store_unread_counts").abortSignal(signal), "unread")
  return new Map(rows.map(row => [row.customer_id, row.unread]))
}

export function UnreadBadge({ count }: { count: number }) {
  return count > 0 ? <span aria-label={count + " unread messages"} className="inline-grid min-w-5 place-items-center rounded-full bg-neutral-800 px-1.5 text-xs font-bold leading-5 text-white">{count}</span> : null
}

function Conversation({ customerId, admin = false }: { customerId: string; admin?: boolean }) {
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  const attempt = useRef("")
  const log = useRef<HTMLDivElement>(null)
  const { rows, error } = useFeed<Message>(signal => supabase!.from("store_messages")
    .select("id,body,sender_id,created_at").eq("customer_id",customerId)
    .order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100).abortSignal(signal), customerId, revision)
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight }, [rows[0]?.id])
  const lastRead = useRef("")
  useEffect(() => {
    const newest = rows[0]?.id
    if (!newest || newest === lastRead.current || document.visibilityState !== "visible") return
    void supabase!.rpc("mark_store_thread_read", {last_message:newest}).then(({error}) => {
      if (!error) lastRead.current = newest
    })
  }, [rows])
  async function send(form: HTMLFormElement) {
    if (!draft.trim() || sending) return
    setSending(true)
    attempt.current ||= crypto.randomUUID()
    try {
      const result = await supabase!.from("store_messages").insert({id:attempt.current, customer_id:customerId, body:draft.trim()})
      if (result.error && result.error.code !== "23505") throw result.error
      setDraft(""); attempt.current = ""; setFailed(false); setRevision(n => n+1)
    } catch { shake(form.querySelector("button")); setFailed(true) } finally { setSending(false) }
  }
  return <div className="grid gap-3">
    <div ref={log} role="log" aria-label="Recent messages" className="flex h-[clamp(12rem,47dvh,29rem)] flex-col gap-2 overflow-auto rounded-lg bg-black/30 p-3">
      {error && <p role="status">Could not sync messages. Retrying…</p>}
      {!error && !rows.length && <p className="text-sm text-neutral-400">Start the conversation.</p>}
      {rows.slice().reverse().map(m => {
        const fromCustomer = m.sender_id === customerId
        return <div key={m.id} className={"max-w-[85%] rounded-xl px-3 py-2 " + (fromCustomer !== admin ? "self-end bg-neutral-700" : "self-start bg-neutral-900")}>
          <small className="text-neutral-300">{fromCustomer ? admin ? "Customer" : "You" : "RESULT support"} · {new Date(m.created_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small>
          <p className="whitespace-pre-wrap break-words">{m.body}</p>
        </div>
      })}
    </div>
    <form className="message-composer flex gap-2" onSubmit={e => {e.preventDefault(); void send(e.currentTarget)}}>
      <input aria-label="Message" placeholder="Write a message…" maxLength={2000} disabled={sending} value={draft}
        onChange={e => {setDraft(e.target.value); attempt.current=""; setFailed(false)}} className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2" />
      <button disabled={sending || !draft.trim()} aria-label="Send message" title="Send message" className="grid size-11 shrink-0 place-items-center rounded-full bg-neutral-800 disabled:opacity-40"><ArrowUp size={20} aria-hidden="true"/></button>
    </form>
    {failed && <p role="alert">Message could not be sent. Try again.</p>}
  </div>
}

export function CustomerChat({ customerId, products }: { customerId: string; products: ShopperItem[] }) {
  const [mode,setMode] = useState<"helper" | "store">("helper")
  const unread = useUnreadCounts()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open,setOpen] = useState(false)
  const [expanded,setExpanded] = useState(false)
  const launcher = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)
  async function closeChat() {
    const panel = dialog.current
    if (!panel?.open || closing.current) return
    closing.current = true
    try {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        await panel.animate([{ transform:"scale(1)" }, { transform:"scale(0)" }], { duration:180, easing:"ease-in" }).finished
      }
    } finally {
      panel.close()
      closing.current = false
    }
  }
  return <>
    <button ref={launcher} aria-haspopup="dialog" type="button" onClick={() => {if (unread.get(customerId)) setMode("store"); setOpen(true); dialog.current?.showModal()}} className="customer-chat-launcher fixed z-40 inline-flex items-center gap-2 rounded-full border border-white/25 bg-neutral-900 px-4 py-2 text-sm text-white shadow-lg" style={{display:open?"none":undefined,bottom:"calc(12px + env(safe-area-inset-bottom))",right:"calc(12px + env(safe-area-inset-right))",height:46}}>
      <MessageCircle size={17} /><span className="max-sm:sr-only">Message us</span> <UnreadBadge count={unread.get(customerId) ?? 0}/>
    </button>
    <dialog ref={dialog} onCancel={e=>{e.preventDefault();void closeChat()}} onClose={() => {setOpen(false); setExpanded(false); requestAnimationFrame(()=>launcher.current?.focus({preventScroll:true}))}} data-expanded={expanded} aria-labelledby="support-title" className="support-panel rounded-2xl border p-4 text-white shadow-2xl sm:p-5">
      <header className="mb-4 flex items-center gap-2"><h2 id="support-title" className="mr-auto text-xl font-semibold">Message us</h2><button className="support-control" aria-label={expanded?"Restore chat size":"Maximize chat"} onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button><button className="support-control" aria-label="Minimize chat" onClick={()=>void closeChat()}><Minus size={18}/></button></header>
      <div className="mb-4 flex gap-2">{(["helper","store"] as const).map(tab =>
        <button key={tab} aria-pressed={mode===tab} onClick={()=>setMode(tab)} className="rounded-full border px-3 py-2 text-sm aria-pressed:bg-neutral-700 aria-pressed:text-black">{tab==="helper" ? "Ask about products" : "Message the store"}</button>)}</div>
      <div className="chat-mode" hidden={mode!=="helper"}><ShoppingHelper products={products} close={()=>void closeChat()}/></div>
      {open && mode==="store" && <div className="chat-mode"><Conversation customerId={customerId}/></div>}
    </dialog>
  </>
}

export function AdminInbox({ customers, unread }: { unread: Map<string,number>; customers: {id:string; email:string}[] }) {
  const [selected,setSelected] = useState("")
  const {rows,error,loading} = useFeed<Thread>(signal => supabase!.rpc("store_message_inbox").abortSignal(signal), "inbox")
  const email = (id:string) => customers.find(person => person.id===id)?.email ?? id
  if (selected) return <div className="admin-thread">
    <header className="mb-3 flex items-center gap-3 border-b pb-3"><button className="page-back shrink-0" aria-label="Back to messages" onClick={() => setSelected("")}><ArrowLeft size={20}/></button>
      <h3 className="min-w-0 break-all font-semibold">{email(selected)}</h3></header>
    <Conversation key={selected} customerId={selected} admin/>
  </div>
  return <div className="grid gap-2">
    {error && <p role="status">Could not sync the inbox. Retrying…</p>}
    {loading && <p role="status">Loading messages…</p>}
    {!loading && !error && !rows.length && <p>No customer messages yet.</p>}
    {rows.map(thread => <button key={thread.customer_id} onClick={() => setSelected(thread.customer_id)} data-unread={Boolean(unread.get(thread.customer_id))} className="inbox-row grid min-w-0 gap-1 rounded-md border px-4 py-3 text-left">
      <span className="flex min-w-0 items-center gap-2"><strong className="min-w-0 truncate">{email(thread.customer_id)}</strong><UnreadBadge count={unread.get(thread.customer_id) ?? 0}/></span>
      <span className="line-clamp-2 break-words text-sm leading-relaxed text-neutral-300">{thread.preview}</span>
      <time className="text-xs tabular-nums text-neutral-400" dateTime={thread.sent_at}>{new Date(thread.sent_at).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}</time>
    </button>)}
  </div>
}
