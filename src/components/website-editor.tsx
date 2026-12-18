import { teeColors } from "./tee-color-tags"
import { useContext, useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { Website, defaults, type Site, type PhotoKey, type Look } from "./website"
import type { RailGarment } from "./ui/product-rail-gallery"

const backgrounds: [PhotoKey, string, string][] = [
  ["topsPhoto", "Tops rack", "/result-store.jpg"],
  ["bottomsPhoto", "Bottoms rack", "/result-shorts-store.jpg"],
  ["storyPhoto", "Brand story", ""],
  ["shopPhoto", "Collection", "/manila-street-life-poster.jpg"],
]
const field = "w-full min-w-0 rounded-lg border bg-background px-3 py-2"
type TextKey = Exclude<keyof Site, PhotoKey | "looks" | "autoplay">

export default function WebsiteEditor({ products }: { products: (RailGarment & { category: string })[] }) {
  const { site, revision, publish } = useContext(Website)
  const [changes, setChanges] = useState<{ draft: Site; base: number | null } | null>(null)
  const draft = changes?.draft ?? site
  const stale = changes !== null && changes.base !== revision
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const files = useRef(new Map<string, File>())
  const dirty = changes !== null
  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (dirty) { event.preventDefault(); event.returnValue = true }
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])
  useEffect(() => {
    const pending = files.current
    return () => pending.forEach((_, url) => URL.revokeObjectURL(url))
  }, [])

  function update(patch: Partial<Site>) {
    setChanges({ draft: { ...draft, ...patch }, base: changes?.base ?? revision })
    setStatus("")
  }
  function editLook(index: number, patch: Partial<Look>) {
    update({ looks: draft.looks.map((look,i) => i === index ? { ...look, ...patch } : look) })
  }
  function move(index: number, direction: number) {
    const looks = [...draft.looks]
    looks.splice(index + direction, 0, ...looks.splice(index, 1))
    update({ looks })
  }
  function upload(label: string, change: (url: string) => void) {
    return <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm focus-within:outline-2 focus-within:outline-yellow-300">
      <ImagePlus size={16} />{label}
      <input className="absolute inset-0 w-full cursor-pointer opacity-0" type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ""
        if (!file) return
        if (!["image/png","image/jpeg","image/webp"].includes(file.type) || !file.size || file.size > 5242880) {
          setStatus("Choose a JPG, PNG or WebP up to 5 MB.")
          return
        }
        const url = URL.createObjectURL(file)
        files.current.set(url, file)
        change(url)
      }} />
    </label>
  }

  async function save() {
    if (!supabase || busy || !dirty || stale) return
    if (draft.looks.some(look => !look.ids.some(id => products.some(p => p.id === id)))) {
      setStatus("Link at least one available product to each look.")
      return
    }
    setBusy(true)
    setStatus("Publishing…")
    const bucket = supabase.storage.from("product-images")
    const uploaded: string[] = []
    let publishing = false
    async function store(url: string) {
      const file = files.current.get(url)
      if (!file) return url
      const path = "website/" + crypto.randomUUID() + "." + file.type.split("/")[1].replace("jpeg","jpg")
      const result = await bucket.upload(path, file)
      if (result.error) throw new Error("Image upload failed. Check storage permissions and try again.")
      uploaded.push(path)
      return bucket.getPublicUrl(path).data.publicUrl
    }
    try {
      const next = structuredClone(draft)
      for (const [key] of backgrounds) next[key] = await store(next[key])
      for (const look of next.looks) look.photo = await store(look.photo)
      publishing = true
      await publish(next)
      setChanges(null)
      files.current.forEach((_, url) => URL.revokeObjectURL(url))
      files.current.clear()
      setStatus("Website published. Refresh the storefront to see your changes.")
    } catch (error) {
      if (!publishing && uploaded.length) await bucket.remove(uploaded)
      setStatus(error instanceof Error ? error.message : "Could not publish changes.")
    } finally { setBusy(false) }
  }
  function featured(key: "firstTop" | "firstBottom", category: string) {
    return <label className="grid min-w-0 gap-1 text-sm">{key === "firstTop" ? "First on tops rack" : "First on bottoms rack"}
      <select className={field} value={draft[key]} onChange={e=>update({[key]:e.target.value})}>
        <option value="">Default order</option>
        {products.filter(p=>p.category === category && (teeColors(p.id)?.[0].id ?? p.id) === p.id)
          .map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
  }
  function text(key: TextKey, label: string, maxLength = 70) {
    const props = { className: field, value: draft[key], maxLength, required: key !== "eyebrow",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update({ [key]: e.target.value }) }
    return <label key={key} className="grid min-w-0 gap-1 text-sm">{label}
      {maxLength > 100 ? <textarea {...props} rows={key === "story" ? 6 : 2}/> : <input {...props}/>}
    </label>
  }

  return <form className="grid gap-4" onSubmit={e=>{ e.preventDefault(); void save() }}>
    <div><h2 className="text-2xl font-semibold">Website</h2>
      <p className="mt-1 text-sm text-neutral-400">Review your changes here before publishing. Use Inventory for product photos and pricing.</p>
    </div>
    {revision === null && <p role="status" className="rounded-lg border border-yellow-300/30 p-3 text-sm text-yellow-200">Preview only. If settings stay unavailable, check your connection and run 202612180001_website_editor.sql in Supabase.</p>}
    <fieldset disabled={busy || revision === null} className="grid min-w-0 gap-4">
      <details className="rounded-xl border p-4" open>
        <summary className="cursor-pointer font-semibold">Homepage and collection</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {text("collection","Collection link and title",32)}{text("eyebrow","Season line")}
          {text("heading","Tops heading")}{text("bottoms","Bottoms heading")}
          {text("caption","Tops instructions",160)}{text("bottomsCaption","Bottoms instructions",160)}
          {text("topsButton","Tops button",24)}{text("bottomsButton","Bottoms button",24)}
          {featured("firstTop","Tops")}{featured("firstBottom","Shorts")}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.autoplay} onChange={e=>update({ autoplay:e.target.checked })}/>Rotate rack items automatically</label>
        </div>
      </details>
      <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Brand story</summary>
        <div className="mt-4 grid gap-3">{text("storyTitle","Heading",40)}{text("story","Story",1200)}</div>
      </details>
      <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Background images</summary>
        <p className="my-3 text-sm text-neutral-400">Use landscape JPG, PNG or WebP up to 5 MB. Reset restores the original image or video.</p>
        <div className="grid gap-4 sm:grid-cols-2">{backgrounds.map(([key,label,fallback])=><div key={key} className="grid gap-2">
          <strong>{label}</strong>
          {draft[key] || fallback ? <img alt={label} src={draft[key] || fallback} className="aspect-video w-full rounded-lg object-cover"/> :
            <video muted playsInline preload="metadata" className="aspect-video w-full rounded-lg object-cover" src="/nyc-crosswalk.mp4"/>}
          <div className="flex gap-3">{upload("Replace image", url=>update({[key]:url}))}
            {draft[key] && <button type="button" onClick={()=>update({[key]:""})}>Reset</button>}</div>
        </div>)}</div>
      </details>
      <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Shop the Look · {draft.looks.length}</summary>
        <div className="mt-4 grid gap-4">{text("lookLabel","Photo button",24)}
          <p className="text-sm text-neutral-400">Select the pieces worn in each photo. Remove all looks to hide this section.</p>
          {draft.looks.map((look,index)=><div key={look.photo} className="grid gap-3 border-t pt-4 sm:grid-cols-[9rem_1fr]">
            <img src={look.photo} loading="lazy" alt={"Look " + (index+1)} className="aspect-[3/4] w-36 rounded-lg object-cover"/>
            <div className="grid content-start gap-3">
              <div className="flex flex-wrap items-center gap-2">{upload("Replace",photo=>editLook(index,{photo}))}
                <button aria-label="Move earlier" className="size-10 disabled:opacity-30" type="button" disabled={!index} onClick={()=>move(index,-1)}><ArrowUp/></button>
                <button aria-label="Move later" className="size-10 disabled:opacity-30" type="button" disabled={index===draft.looks.length-1} onClick={()=>move(index,1)}><ArrowDown/></button>
                <button aria-label="Remove look" type="button" className="size-10 text-red-300" onClick={()=>update({looks:draft.looks.filter((_,i)=>i!==index)})}><Trash2 size={18}/></button>
              </div>
              <details><summary className="cursor-pointer text-sm text-yellow-300">{look.ids.length ? look.ids.map(id=>products.find(p=>p.id===id)?.name ?? id).join(" · ") : "Choose products"}</summary>
                {products.map(p=><label key={p.id} className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={look.ids.includes(p.id)} onChange={e=>editLook(index,{ids:e.target.checked ? [...look.ids,p.id] : look.ids.filter(id=>id!==p.id)})}/>{p.name}</label>)}
              </details>
            </div>
          </div>)}
          <div className="flex flex-wrap items-center gap-4">{upload("Add look",photo=>update({looks:[...draft.looks,{photo,ids:[]}]}))}
            <button type="button" onClick={()=>update({looks:defaults.looks})}>Restore original looks</button></div>
        </div>
      </details>
    </fieldset>
    <div className="sticky bottom-2 z-10 flex flex-wrap items-center gap-3 rounded-xl border bg-neutral-950 p-3 shadow-xl">
      <p role="status" className="mr-auto text-sm">{stale ? "A newer version was published. Discard your edits to load it." : status || (revision === null ? "Publishing unavailable" : dirty ? "Unpublished changes" : "Up to date")}</p>
      {dirty && <button type="button" disabled={busy} onClick={()=>{setChanges(null);setStatus("");files.current.forEach((_, url)=>URL.revokeObjectURL(url));files.current.clear()}}>Discard</button>}
      <button className="rounded-full bg-yellow-300 px-4 py-3 text-sm font-semibold text-black disabled:opacity-50" disabled={!dirty || busy || stale}>Publish website</button>
    </div>
  </form>
}
