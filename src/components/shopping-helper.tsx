import { ArrowUp } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { findForShopper, type ShopperItem } from "@/lib/shopping-helper"
import { formatPeso } from "@/lib/money"
import { supabase } from "@/lib/supabase"

type Turn = { role:"user" | "model"; text:string; ids?:string[]; offline?:boolean }

export default function ShoppingHelper({ products, close }: {products: ShopperItem[]; close: () => void}) {
  const [draft,setDraft] = useState("")
  const [turns,setTurns] = useState<Turn[]>([])
  const [busy,setBusy] = useState(false)
  const pending = useRef(false)
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight }, [turns,busy])
  async function ask(value:string) {
    const text=value.trim()
    if (!text || pending.current) return
    const next: Turn[] = [...turns,{role:"user",text}]
    setDraft(""); setTurns(next); setBusy(true); pending.current=true
    try {
      const {data,error} = await supabase!.functions.invoke("shop-assistant",{body:{
        turns:next.slice(-11).map(({role,text})=>({role,text})),
        catalog:products.map(({id,name,category,price,sizeStock})=>({id,name,category,price,sizeStock})),
      }})
      if(error || typeof data?.reply !== "string") throw Error()
      setTurns([...next,{role:"model",text:data.reply,ids:data.ids}])
    } catch {
      const fallback=findForShopper(text,products,turns.at(-1)?.ids,turns.at(-2)?.text)
      setTurns([...next,{role:"model",offline:true,text:fallback.reply,ids:fallback.items.map(p=>p.id)}])
    } finally { pending.current=false; setBusy(false) }
  }
  return <div className="grid gap-3">
    <div ref={log} role="log" aria-label="Shopping assistant conversation" className="grid h-[clamp(12rem,47dvh,29rem)] content-start gap-3 overflow-auto rounded-lg bg-black/25 p-3 text-sm">
      {!turns.length && <div className="support-welcome">
        <div><h3 className="mb-2 text-2xl font-semibold">Kumusta!</h3><p>Ask about sizing, stock, or a fit within your budget. English, Tagalog, and Taglish are welcome.</p></div>
        {products[0] && <a href={"#product/"+products[0].id} onClick={close} className="support-product"><img src={products[0].image} alt="" /><span>{products[0].name}</span></a>}
      </div>}
      {turns.map((turn,i)=><div key={i} className={turn.role==="user"?"justify-self-end rounded-lg bg-neutral-700 p-2":"grid gap-2"}>
        {turn.offline && <small className="text-neutral-400">AI unavailable · Basic inventory search</small>}
        <p className="whitespace-pre-wrap break-words">{turn.text}</p>
        {turn.ids?.map(id=>{const item=products.find(p=>p.id===id); return item && <a key={id} onClick={close} href={"#product/"+id} className="flex items-center gap-2 border-t pt-2">
          <img src={item.image} alt="" className="size-10 object-contain"/><span>{item.name}{item.price != null && " · "+formatPeso(item.price)} ↗</span></a>})}
      </div>)}
      {busy && <p role="status">Typing…</p>}
    </div>
    {!turns.length && <div className="flex flex-wrap gap-2">{["May shorts na medium?","Tops under ₱950"].map(q=><button key={q} className="rounded-full border px-3 py-1 text-sm" onClick={()=>void ask(q)}>{q}</button>)}</div>}
    <form className="message-composer flex gap-2" onSubmit={e=>{e.preventDefault();void ask(draft)}}>
      <input aria-label="Ask the shopping assistant" placeholder="Ask about the collection…" value={draft} maxLength={1000} onChange={e=>setDraft(e.target.value)} className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2"/>
      <button disabled={busy || !draft.trim()} aria-label="Send message" title="Send message" className="grid size-11 shrink-0 place-items-center rounded-full bg-neutral-800 disabled:opacity-40"><ArrowUp size={20} aria-hidden="true"/></button>
    </form>
  </div>
}
