import { camoSprintId } from "./demo"
import { useLayoutEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react"
import { isOneSize, sizes, type Size, type SizeStock } from "@/lib/sizes"
import Price from "./price"

const looks = [
  { photo: "/plaid-white-model.png", ids: ["stack-check-white", "result-camo"] },
  { photo: "/result-puffer-red-model.jpg", ids: ["result-puffer-red", "result-skull-cap-black"] },
  { photo: "/result-shell-lookbook.png", ids: ["result-shell-jacket", "result-shell-pants"] },
  { photo: "/shorts/stone-double-knee-model.png", ids: ["stop-copying-tee", "stone-double-knee"] },
  { photo: "/camo-sprint-model.png", ids: [camoSprintId, "track-fleece-shorts"] },
  { photo: "/runner-tee-model.png", ids: ["track-star-runner-tee", "stone-double-knee"] },
  { photo: "/plaid-black-model.png", ids: ["stack-check-black", "result-camo"] },
  { photo: "/shorts/track-fleece-model-back.png", ids: ["track-star-runner-tee", "track-fleece-shorts"] },
]

type Product = {
  id: string
  name: string
  image?: string
  tag?: string
  originalTag?: string
  sizeStock?: SizeStock
}

type Props = {
  products: Product[]
  cart: Record<string, number>
  admin: boolean
  customer: boolean
  signIn: () => void
  quantity: (key: string, value: number) => void
}

function LookItem({ item, cart, admin, customer, signIn, quantity }: Omit<Props, "products"> & { item: Product }) {
  const single = isOneSize(item.id)
  const [size, setSize] = useState<Size | "">(single ? "M" : "")
  const key = item.id + "|" + size
  const count = cart[key] ?? 0
  const stock = item.sizeStock
  const available = (s: Size) => (stock?.[s] ?? 0) > (cart[item.id + "|" + s] ?? 0)
  const soldOut = stock && !sizes.some(s => stock[s] > 0)
  const full = stock && !soldOut && !sizes.some(available)

  return <li className="flex flex-wrap items-center gap-4 border-b border-white/15 py-5">
    <a href={"#product/" + item.id} className="flex min-w-48 flex-1 items-center gap-4">
      <img src={item.image} alt="" className="h-24 w-20 rounded-md bg-neutral-200 object-contain p-1" />
      <div>
        <h3 className="mb-2 text-sm font-bold uppercase">{item.name} <ArrowUpRight className="inline" size={15}/></h3>
        <Price current={item.tag} original={item.originalTag}/>
      </div>
    </a>
    {!admin && <div className="flex flex-wrap items-center gap-2">
      {single ? <span className="text-sm">One size</span> : stock && !soldOut && !full &&
        <select aria-label={"Size for " + item.name} value={size} onChange={e => setSize(e.target.value as Size)}
          className="rounded-lg border border-white/30 bg-neutral-900 px-2 py-2 text-sm">
          <option value="">Size</option>
          {sizes.map(s => <option key={s} disabled={!available(s)}>{s}</option>)}
        </select>}
      <button type="button" disabled={!stock || !size || !available(size)}
        className="inline-flex items-center gap-2 rounded-lg bg-[#ffdf00] px-3 py-2.5 text-sm font-semibold text-black disabled:bg-neutral-800 disabled:text-neutral-300"
        onClick={() => customer ? quantity(key, count + 1) : signIn()}>
        <ShoppingBag size={15}/>{!stock ? "Stock unavailable" : soldOut ? "Out of stock" : full || (size && !available(size)) ? "All in cart" : "Add to cart"}
      </button>
      <span role="status" className="text-xs text-neutral-300">{count > 0 && count + " in cart"}</span>
    </div>}
  </li>
}

export default function ShopLooks({ products, ...actions }: Props) {
  const strip = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: true })
  useLayoutEffect(() => {
    const node = strip.current!
    function update() {
      const left = node.scrollLeft > 1
      const right = node.scrollLeft + node.clientWidth < node.scrollWidth - 1
      setEdges(prev => prev.left === left && prev.right === right ? prev : { left, right })
    }
    const resize = new ResizeObserver(update)
    resize.observe(node)
    node.addEventListener("scroll", update)
    update()
    return () => {
      resize.disconnect()
      node.removeEventListener("scroll", update)
    }
  }, [])
  function slide(direction: number) {
    const node = strip.current!
    const tile = node.firstElementChild
    if (!tile) return
    node.scrollBy({ left: direction * tile.getBoundingClientRect().width, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
  }
  const arrow = "absolute top-1/2 -translate-y-1/2 z-10 grid size-10 place-items-center rounded-full bg-black/70 text-white border border-white/40 hover:bg-black"
  const dialog = useRef<HTMLDialogElement>(null)
  const [look, setLook] = useState(looks[0])
  const items = look.ids.flatMap(id => products.filter(p => p.id === id))
  return <section aria-label="Shop the look" className="relative">
    <div ref={strip} className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
    {looks.map(entry => <button key={entry.photo} type="button" aria-haspopup="dialog"
      aria-label={"Shop the look featuring " + products.find(p => p.id === entry.ids[0])?.name}
      className="look-tile w-1/2 shrink-0 snap-start md:w-1/4 group relative isolate grid aspect-[3/4] place-items-center overflow-hidden"
      onClick={() => { setLook(entry); dialog.current?.showModal() }}>
      <img src={entry.photo} loading="lazy" alt="" className="absolute inset-0 -z-10 size-full object-cover motion-safe:transition-[filter] motion-safe:duration-500 ease-in-out group-hover:brightness-50 group-focus-visible:brightness-50"/>
      <span className="look-label rounded-lg border border-white/60 bg-black/45 px-3 py-2 text-sm font-medium text-white opacity-0 motion-safe:transition-opacity motion-safe:duration-500 ease-in-out group-hover:opacity-100 group-focus-visible:opacity-100 sm:px-5 sm:py-3">Shop the look</span>
    </button>)}
    </div>
    {edges.left && <button type="button" className={arrow + " left-3"} aria-label="Previous look" onClick={() => slide(-1)}><ChevronLeft /></button>}
    {edges.right && <button type="button" className={arrow + " right-3"} aria-label="Next look" onClick={() => slide(1)}><ChevronRight /></button>}
    <dialog ref={dialog} aria-label="Shop the look" className="fixed inset-0 m-auto max-h-[90svh] w-[94vw] max-w-6xl overflow-auto rounded-xl bg-neutral-950 text-white backdrop:bg-black/75"
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <div className="grid md:grid-cols-[44%_1fr]">
        <button type="button" aria-label="Back to home" onClick={() => dialog.current?.close()}
          className="absolute left-3 top-3 z-10 grid size-11 place-items-center rounded-full bg-black/75 text-white"><ArrowLeft size={20}/></button>
        <img src={look.photo} alt={items.map(item => item.name).join(" with ")} className="h-[36svh] w-full object-contain md:h-[min(80svh,42rem)] md:object-cover"/>
        <div className="p-5 md:p-8">
          <h2 className="border-b border-white/15 pb-5 text-2xl font-semibold">Shop the look</h2>
          <ul>{items.map(item => <LookItem key={item.id} item={item} {...actions} signIn={() => { dialog.current?.close(); actions.signIn() }}/>)}</ul>
        </div>
      </div>
    </dialog>
  </section>
}
