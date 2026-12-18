import { shake } from "@/lib/form-feedback"
import StoryCopy from "./story-copy"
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
  const [active, setActive] = useState<TextKey | null>(null)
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
          shake(event.target.closest("label"))
          setStatus("Choose a JPG, PNG or WebP up to 5 MB.")
          return
        }
        const url = URL.createObjectURL(file)
        files.current.set(url, file)
        change(url)
      }} />
    </label>
  }

  async function save(form: HTMLFormElement) {
    if (!supabase || busy || !dirty || stale) return
    if (draft.looks.some(look => !look.ids.some(id => products.some(p => p.id === id)))) {
      shake(form.querySelector('button[type="submit"]'))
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
      shake(form.querySelector('button[type="submit"]'))
      if (!publishing && uploaded.length) await bucket.remove(uploaded)
      setStatus(error instanceof Error ? error.message : "Could not publish changes.")
    } finally { setBusy(false) }
  }
  function featured(key: "firstTop" | "firstBottom", category: string) {
    return <label className="grid min-w-0 gap-1 text-sm">First item on the rack
      <select className={field} value={draft[key]} onChange={e=>update({[key]:e.target.value})}>
        <option value="">Default order</option>
        {products.filter(p=>p.category === category && (teeColors(p.id)?.[0].id ?? p.id) === p.id)
          .map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
  }
  function text(key: TextKey, label: string, maxLength = 70) {
    const props = { className: field, value: draft[key], maxLength, required: key !== "eyebrow",
      id: "website-" + key, onFocus: () => setActive(key), onBlur: () => setActive(null),
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update({ [key]: e.target.value }) }
    return <label key={key} className="grid min-w-0 gap-1 text-sm">{label}
      {maxLength > 100 ? <textarea {...props} rows={key === "story" ? 6 : 2}/> : <input {...props}/>}
    </label>
  }

  function previewText(key: TextKey, style: string) {
    return <button type="button" className={"preview-copy " + style} data-active={active === key}
      onClick={() => {
        const input = document.getElementById("website-" + key)
        const panel = input?.closest("details")
        if (panel) panel.open = true
        input?.focus()
      }}>
      {key === "story" && draft.story ? <StoryCopy text={draft.story}/> : draft[key] || "Add text"}
    </button>
  }
  function backdrop(key: PhotoKey) {
    const src = draft[key] || backgrounds.find(([id]) => id === key)?.[2]
    const style = "absolute inset-0 -z-10 size-full object-cover brightness-[.42]"
    return src ? <img alt="" className={style} src={src} loading="lazy"/> :
      <img alt="" className={style} src="/nyc-crosswalk-poster.jpg"/>
  }
  function rackEditor(top: boolean) {
    const category = top ? "Tops" : "Shorts"
    const first = top ? "firstTop" : "firstBottom"
    const heading = top ? "heading" : "bottoms"
    const caption = top ? "caption" : "bottomsCaption"
    const button = top ? "topsButton" : "bottomsButton"
    const items = products.filter(p => p.category === category && (teeColors(p.id)?.[0].id ?? p.id) === p.id)
    const index = items.findIndex(p => p.id === draft[first])
    if (index > 0) items.unshift(...items.splice(index, 1))
    return <section className="grid min-w-0 content-start gap-4 rounded-xl border p-4 focus-within:border-yellow-300/50">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{top ? "Tops rack" : "Bottoms rack"}</h3>
        <span className="text-xs text-neutral-400">{top ? "Top of homepage" : "Below tops"}</span>
      </div>
      <div className="relative isolate flex min-h-64 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg px-3 py-5 text-center text-white">
        {backdrop(top ? "topsPhoto" : "bottomsPhoto")}
        {top && previewText("eyebrow","text-[10px] uppercase tracking-widest")}
        {previewText(heading,"text-base font-semibold")}
        <div className="mt-1 flex w-full justify-center border-t-2 border-white/70" aria-hidden="true">
          {items.slice(0,4).map(p => <img key={p.id} alt="" src={p.image} className="h-24 w-1/4 object-contain object-top"/>)}
        </div>
        {previewText(caption,"text-xs")}
        {previewText(button,"rounded-full bg-yellow-300 px-4 py-2 text-xs font-bold uppercase text-black")}
      </div>
      {top && text("eyebrow","Small line above the heading (optional)")}
      {text(heading,"Heading above the rack")}
      {text(caption,"Instructions when no item is selected",160)}
      {text(button,"Shop button below the rack",24)}
      {featured(first,category)}
    </section>
  }

  return <form className="website-editor grid min-w-0 gap-4" onSubmit={e=>{ e.preventDefault(); void save(e.currentTarget) }}>
    <div><h2 className="text-2xl font-semibold">Website editor</h2>
      <p className="mt-1 text-sm text-neutral-400">Changes stay in preview until you publish. Edit product photos and prices in Inventory.</p>
    </div>
    {revision === null && <p role="status" className="rounded-lg border border-yellow-300/30 p-3 text-sm text-yellow-200">Preview only. If settings stay unavailable, check your connection and run 202612180001_website_editor.sql in Supabase.</p>}
    <fieldset disabled={busy || revision === null} className="grid min-w-0 gap-4">
      <section className="grid items-center gap-4 rounded-xl border p-4 md:grid-cols-2">
        <div><h3 className="font-semibold">Store navigation</h3>
          <p className="mt-1 text-sm text-neutral-400">This text appears in the upper-left homepage link and as the title of the collection page.</p>
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="relative isolate flex items-center justify-between gap-4 overflow-hidden rounded-lg p-4">
            {backdrop("topsPhoto")}
            {previewText("collection","text-left text-xs font-bold uppercase text-yellow-300")}
            <img src="/result-brand/track-star-chrome.svg" alt="" className="w-16"/>
          </div>
          {text("collection","Collection link and page title",32)}
        </div>
      </section>
      <div><h3 className="font-semibold">Homepage racks</h3>
        <p className="mt-1 text-sm text-neutral-400">Select text in either preview to edit it. Each preview shows the first four items.</p>
      </div>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">{rackEditor(true)}{rackEditor(false)}</div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.autoplay} onChange={e=>update({ autoplay:e.target.checked })}/>Rotate items automatically on both racks</label>
      <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Brand story</summary>
        <p className="my-3 text-sm text-neutral-400">Bottom of the homepage. Select the heading or paragraph in the preview to edit it.</p>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="relative isolate grid min-h-64 min-w-0 content-center gap-4 overflow-hidden rounded-lg p-6 text-white sm:grid-cols-[1fr_2fr]">
            {backdrop("storyPhoto")}
            <img className="w-28 place-self-center" alt="RESULT" src="/result-brand/track-star-chrome.svg"/>
            <div className="grid min-w-0 justify-items-start gap-3">
              {previewText("storyTitle","result-wordmark text-left text-3xl")}
              {previewText("story","text-left text-sm leading-relaxed")}
            </div>
          </div>
          <div className="grid min-w-0 gap-4">{text("storyTitle","Story heading",40)}{text("story","Brand story",1200)}</div>
        </div>
      </details>
      <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Background images</summary>
        <p className="my-3 text-sm text-neutral-400">Use landscape JPG, PNG or WebP up to 5 MB. Reset restores the original image or video.</p>
        <div className="grid gap-4 sm:grid-cols-2">{backgrounds.map(([key,label])=><div key={key} className="grid min-w-0 content-start gap-3 rounded-lg border p-3 focus-within:border-yellow-300">
          <div className="flex flex-wrap items-center justify-between gap-1"><strong>{label}</strong>
            <span className="text-xs text-neutral-400">{draft[key] ? "Custom image" : key === "storyPhoto" || key === "shopPhoto" ? "Original video" : "Original image"}</span>
          </div>
          <div className="relative isolate grid aspect-video place-items-center overflow-hidden rounded-lg px-4 text-white">
            {backdrop(key)}
            {previewText(({topsPhoto:"heading",bottomsPhoto:"bottoms",storyPhoto:"storyTitle",shopPhoto:"collection"} as const)[key],"text-lg font-semibold")}
          </div>
          <div className="flex flex-wrap gap-3">{upload("Replace image", url=>update({[key]:url}))}
            {draft[key] && <button type="button" onClick={()=>update({[key]:""})}>Reset</button>}</div>
        </div>)}</div>
      </details>
      <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Shop the Look · {draft.looks.length}</summary>
        <div className="mt-4 grid gap-4">{text("lookLabel","Button shown on every model photo",24)}
          <p className="text-sm text-neutral-400">Between the racks on the homepage. Link the products customers can shop from each photo. Remove all photos to hide this section.</p>
          {draft.looks.map((look,index)=><div key={look.photo} className="grid min-w-0 gap-4 rounded-lg border p-3 focus-within:border-yellow-300/60 sm:grid-cols-[11rem_1fr]">
            <div className="relative isolate grid aspect-[3/4] w-full max-w-52 place-items-center self-start overflow-hidden rounded-lg px-3">
              <img src={look.photo} loading="lazy" alt={"Look " + (index+1)} className="absolute inset-0 -z-10 size-full object-cover"/>
              {previewText("lookLabel","rounded-lg border border-white/60 bg-black/60 px-2 py-2 text-sm text-white")}
            </div>
            <div className="grid content-start gap-3">
              <strong>Look {index+1} of {draft.looks.length}</strong>
              <div className="flex flex-wrap gap-2">
                {look.ids.map(id => products.find(p => p.id === id)).map(p => p && <img key={p.id} loading="lazy" src={p.image} alt={p.name} title={p.name} className="size-14 rounded-md bg-neutral-200 object-contain p-1"/>)}
              </div>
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
      <button type="submit" className="rounded-full bg-yellow-300 px-4 py-3 text-sm font-semibold text-black disabled:opacity-50" disabled={!dirty || busy || stale}>Publish website</button>
    </div>
  </form>
}
