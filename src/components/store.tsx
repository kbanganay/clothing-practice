import { flyToCart } from "@/lib/fly-to-cart"
import { shake } from "@/lib/form-feedback"
import { useContext } from "react"
import { Website } from "./website"
import ShopLooks from "./shop-looks"
import ProductZoom from "./product-zoom"
import {PhotoEditor,photoSlots,type PhotoSlot} from "./product-photo"
import DeliveryAddress from "./delivery-address"
import Price from "./price"
import StockLabel from "./stock-label"
import { CustomerChat } from "./store-chat"
import CollectionItem from "./collection-item"
import { formatPeso } from "@/lib/money"
import {sizes,splitVariant,isOneSize,sizeLabel,type Size} from "@/lib/sizes"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft, LayoutDashboard, ShoppingBag, UserRound } from "lucide-react"
import ClothingRailHeroDemo, { STORE_ITEMS, camoSprintId, catalogPrices } from "./demo"

const priceRevision = Date.parse("2026-12-13T00:00:00+08:00")
const launchPrices = new Map([
  ["result-puffer-black", { from: 950, to: catalogPrices.puffer }],
  ["result-puffer-red", { from: 950, to: catalogPrices.puffer }],
  ["result-camo", { from: 925, to: catalogPrices.camoCargo }],
  ["result-shell-jacket", { from: 950, to: catalogPrices.shellJacket }],
  ["result-shell-pants", { from: 950, to: catalogPrices.shellPants }],
  ["track-fleece-shorts", { from: 950, to: catalogPrices.fleeceShorts }],
  ["stone-double-knee", { from: 950, to: catalogPrices.doubleKnee }],
])

const retiredProducts = new Map([
  ["my-shirt", "My shirt"], ["cc-graphic", "Graphic tee · CCgather"],
  ["cardigan-olive", "Knit cardigan · Olive"], ["hoodie-heather", "Hoodie · Maestiq"],
  ["polo-forest", "Piqué polo · Forest"], ["henley-brick", "Henley · Brick"],
  ["oversized-ochre", "Oversized tee · CCgather"], ["thorn-cargo", "Thorn cargo shorts"],
  ["star-denim", "Star denim shorts"], ["chevron-mesh", "Chevron mesh shorts"],
  ["breton", "Breton long sleeve"], ["oxford-sky", "Oxford shirt · Sky"],
  ["sweat-lilac", "Crewneck sweatshirt · Lilac"],
])
import { supabase } from "@/lib/supabase"
import AdminDashboard, { type Customer, type Inventory, type Order, type OrderDecision } from "./admin-dashboard"

type Cart = { attempt: string; quantities: Record<string, number> }

const button = "justify-self-start min-h-11 rounded-full bg-neutral-800 px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
const link = "rounded px-2 py-2 text-sm link-hover"
const field = "rounded-lg border bg-background px-3 py-2"
import TeeColorTags, { teeColors } from "./tee-color-tags"
import ColorwayPhoto from "./colorway-photo"
function ProductGallery({item}:{item:{id:string;name:string;image?:string;backImage?:string;sideImage?:string;modelImage?:string;modelBackImage?:string}}) {
  const images = {Front:item.image,Back:item.backImage,Side:item.sideImage,"On model":item.modelImage,"On model (back)":item.modelBackImage}
  const [slot,setSlot] = useState<PhotoSlot>("Front")
  return <div className="grid gap-3">
    <div className="relative h-[min(96vw,46svh)] sm:h-[58svh]">{images[slot] ? <ProductZoom key={slot}><ColorwayPhoto src={images[slot]} alt={item.name+" · "+slot} className="h-[min(96vw,46svh)] sm:h-[58svh] w-full object-contain"/></ProductZoom> : <p className="min-h-28">No photo yet.</p>}</div>
    <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Product photos">
      {photoSlots.filter(key => images[key]).map(key => <button key={key} type="button"
        aria-label={`Show ${key.toLowerCase()} photo`} title={key} aria-pressed={key === slot}
        className="product-thumbnail size-14 overflow-hidden rounded-md border-2 focus-visible:outline-2 focus-visible:outline-white sm:size-16"
        onClick={() => setSlot(key)}>
        <img src={images[key]} alt="" className="size-full object-contain" />
      </button>)}
    </div>

  </div>
}
function productPricing(regular: number, sale: number | null) {
  if (sale !== null && (sale <= 0 || sale >= regular)) throw new Error("Sale price must be greater than zero and lower than the original price.")
  return { price: sale ?? regular, original_price: sale === null ? null : regular }
}
const emptyCart = (): Cart => ({ attempt: crypto.randomUUID(), quantities: {} })

function readCart(key: string): Cart {
  try {
    const cart = JSON.parse(localStorage.getItem(key) ?? "null")
    if (cart && typeof cart.attempt === "string" && cart.quantities && !Array.isArray(cart.quantities)
      && typeof cart.quantities === "object" && Object.entries(cart.quantities).every(([id, n]) =>
        /^[a-zA-Z0-9-]+(?:\|(S|M|L|XL))?$/.test(id) && typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 999999)) return { ...cart, quantities:Object.fromEntries(Object.entries(cart.quantities).map(([k,v])=>[k.includes("|")?k:k+"|M",v])) } as Cart
  } catch { /* A new cart also works with storage disabled. */ }
  return emptyCart()
}

export default function Store({ email, userId, signIn, navHost, mainLinks }: { email: string | null; userId: string | null; signIn: () => void; navHost: HTMLElement | null; mainLinks: HTMLElement | null }) {
  const [requestedPage, setPage] = useState(window.location.hash.slice(1))
  const [admin, setAdmin] = useState<boolean | null>(null)
  const { site } = useContext(Website)
  const customer = Boolean(userId) && admin === false
  const personalPage = requestedPage === "checkout" || requestedPage === "cart" || ["profile", "cart-checkout"].includes(requestedPage)
  const page = userId && personalPage && !customer ? (admin ? "admin" : "collection") : requestedPage
  const isShop = ["shop", "shop-shirts", "shop-shorts", "shop-accessories"].includes(page)
  const isProduct = page.startsWith("product/")
  const lastCollection = useRef<string | null>(null)
  useEffect(() => { if (isShop) lastCollection.current = page }, [isShop, page])
  const categories = page === "shop-shirts" ? ["Tops"] : page === "shop-shorts" ? ["Shorts"] : page === "shop-accessories" ? ["Accessories"] : ["Tops", "Shorts", "Accessories"]
  const [query, setQuery] = useState("")
  const [inventory, setInventory] = useState<Inventory[]>([])
  const [selected,setSelected] = useState<Record<string,Size>>({})
  const [orders, setOrders] = useState<Order[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [revision, setRevision] = useState(0)
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const orderPlaced = useRef(false)
  function finishCheckout() {
    orderPlaced.current = true
    window.location.replace("#shop")
  }
  const [message, setMessage] = useState("")
  const [loadError, setLoadError] = useState("")
  const [busy, setBusy] = useState(false)
  const key = "clothing-cart-" + userId
  const [cart, setCart] = useState(() => readCart(key))
  const [instant, setInstant] = useState<Cart | null>(() => {
    try { return JSON.parse(sessionStorage.getItem(key + "-checkout") ?? "null") } catch { return null }
  })
  const count = Object.values(cart.quantities).reduce((sum, qty) => sum + qty, 0)
  const cartAvailable = Object.entries(cart.quantities).every(([id, qty]) =>
    qty <= (inventory.find(row => row.product_id === splitVariant(id).product)?.size_stock?.[splitVariant(id).size ?? "M"] ?? 0))
  const catalog = useMemo(() => STORE_ITEMS.concat(inventory.flatMap(row => {
    if (row.product_id === camoSprintId || !row.name || !row.category || !row.image_path || !supabase) return []
    return [{ id: row.product_id, name: row.name, category: row.category,
      description: row.description ?? "", image: supabase.storage.from("product-images").getPublicUrl(row.image_path).data.publicUrl }]
  })).map(item=>{
    const row = inventory.find(row=>row.product_id===item.id)
    const paths = row?.photo_paths
    const url=(slot:PhotoSlot)=>paths?.[slot] && supabase?.storage.from("product-images").getPublicUrl(paths[slot]!).data.publicUrl
    return {...item, name:row?.name ?? item.name, description:row?.description ?? item.description, image:url("Front") || item.image,backImage:url("Back") || item.backImage,sideImage:url("Side") || item.sideImage,modelImage:url("On model") || item.modelImage || (item.id==="result-camo"?"/shorts/result-camo-lookbook.png":undefined),modelBackImage:url("On model (back)") || item.modelBackImage}
  }), [inventory])
  const productName = (id: string) => catalog.find(item => item.id === id)?.name ?? retiredProducts.get(id) ?? id
  const products = useMemo(() => catalog.map(item => {
    const row = inventory.find(row => row.product_id === item.id)
    return { ...item, price: row?.price, originalTag: row?.original_price ? formatPeso(row.original_price) : undefined, confirmedStock: row?.size_stock ? Object.values(row.size_stock).reduce((total,n) => total + n, 0) : row?.stock === 0 ? 0 : null, tag: row ? formatPeso(row.price) : item.tag, sizeStock: row?.size_stock, stock: row?.stock ?? 0 }
  }), [catalog, inventory])

  const listingProducts = products.filter(product => {
    const colors = teeColors(product.id)
    return !colors || colors[0].id === product.id
  }).map(product => {
    const colors = teeColors(product.id)
    const alternateColor = colors && products.find(other => other.id === colors[1].id)
    return { ...product, alternateColor }
  })
  function rack(category: "Tops" | "Shorts", first: string) {
    const pieces = listingProducts.filter(item => item.category === category)
    const index = pieces.findIndex(item => item.id === first)
    if (index > 0) pieces.unshift(...pieces.splice(index, 1))
    return pieces
  }
  const matches = listingProducts.filter(item => categories.includes(item.category) &&
    (item.name + " " + (item.alternateColor?.name ?? "") + " " + (item.category === "Tops" ? "shirts tops" : item.category === "Shorts" ? "bottoms" : "accessories headwear")).toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    const navigate = () => {
      setPage(window.location.hash.slice(1))
      setMessage(orderPlaced.current ? "Order placed successfully." : "")
      orderPlaced.current = false
      setQuery("")
    }
    window.addEventListener("hashchange", navigate)
    return () => window.removeEventListener("hashchange", navigate)
  }, [])
  const productColors = isProduct ? teeColors(page.slice("product/".length)) : undefined
  const scrollPage = productColors ? "product/" + productColors[0].id : page
  useEffect(() => {
    if (isShop || isProduct) window.scrollTo(0, 0)
  }, [isShop, isProduct, scrollPage])
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(cart)) } catch { /* Session-only cart. */ }
  }, [cart, key])
  useEffect(() => {
    const client = supabase
    if (!client) return
    const controller = new AbortController()
    const signal = controller.signal
    let refreshTimer: number | undefined
    async function load() {
      if (!client) return
      if (page === "admin") setLoadingDashboard(true)
      const [stock, role] = await Promise.all([
        client.from("product_prices").select("*").abortSignal(signal),
        userId ? client.from("store_admins").select("user_id").eq("user_id", userId).abortSignal(signal).maybeSingle() : null,
      ])
      if (signal.aborted) return
      let setupError = ""
      // Only migrate untouched launch prices. Never reapply after an admin edit.
      if (page === "admin" && role?.data && stock.data) {
        const rows = stock.data
        await Promise.all(rows.map(async (row, index) => {
          const change = launchPrices.get(row.product_id)
          if (!change || row.price !== change.from || row.original_price !== null ||
              (row.inventory_edited_at && Date.parse(row.inventory_edited_at) >= priceRevision)) return
          let update = client.from("product_prices").update({ price: change.to })
            .eq("product_id", row.product_id).eq("price", change.from).is("original_price", null)
          update = row.inventory_edited_at ? update.eq("inventory_edited_at", row.inventory_edited_at)
            : update.is("inventory_edited_at", null)
          const result = await update.select("*").abortSignal(signal).maybeSingle()
          if (result.data) rows[index] = result.data
          else setupError = "Some prices could not sync. Retry to refresh inventory."
        }))
        if (signal.aborted) return
      }
      if (page === "admin" && role?.data && stock.data && !stock.data.some(row => row.product_id === camoSprintId)) {
        try {
          const row = await registerCamoSprint()
          if (signal.aborted) return
          stock.data.push(row)
        } catch {
          if (signal.aborted) return
          setupError = "Camo Sprint inventory could not sync. Retry to register it."
        }
      }
      setLoadError(stock.error || role?.error ? "Store data could not be loaded." : setupError)
      setInventory((stock.data ?? []).filter(row => !retiredProducts.has(row.product_id)))
      const privileged = Boolean(role?.data)
      setAdmin(role?.error ? null : privileged)
      if (userId && page === "admin" && privileged) {
        async function refreshPurchases() {
          if (!client || signal.aborted) return
          const history: Order[] = []
          const pageSize = 500
          let failed = false
          for (let offset = 0; ; offset += pageSize) {
            const request = client.from("store_orders").select("*")
              .order("created_at", { ascending: false }).order("id", { ascending: false })
            const batch = await request.range(offset, offset + pageSize - 1).abortSignal(signal)
            if (signal.aborted) return
            if (batch.error) { failed = true; break }
            history.push(...batch.data)
            if (batch.data.length < pageSize) break
          }
          const accounts = await client.rpc("store_accounts").abortSignal(signal)
          if (signal.aborted) return
          if (!failed) setOrders(Array.from(new Map(history.map(order => [order.id, order])).values()))
          if (accounts?.data) setCustomers(accounts.data)
          setLoadError(failed || accounts?.error ? "Purchase history could not sync. Retry to refresh." :
            stock.error || role?.error ? "Store data could not be loaded." : setupError)
          refreshTimer = window.setTimeout(() => void refreshPurchases(), 5000)
        }
        await refreshPurchases()
        if (signal.aborted) return
      }
      if (page === "admin") setLoadingDashboard(false)
    }
    let inventoryTimer: number | undefined
    let refreshing = false
    async function refreshInventory() {
      if (!client || signal.aborted || document.hidden || refreshing) return
      refreshing = true
      try {
        const { data, error } = await client.from("product_prices").select("*").abortSignal(signal)
        if (signal.aborted || error || !data) return
        // Replacing a dashboard row remounts its inputs. Keep drafts intact.
        if (page === "admin" && document.querySelector('.inventory-row[data-unsaved="true"]')) return
        const rows = data.filter(row => !retiredProducts.has(row.product_id))
        setInventory(previous => JSON.stringify(previous) === JSON.stringify(rows) ? previous : rows)
      } finally {
        refreshing = false
      }
    }
    void load().then(() => {
      if (signal.aborted) return
      inventoryTimer = window.setInterval(refreshInventory, 15000)
      window.addEventListener("focus", refreshInventory)
      document.addEventListener("visibilitychange", refreshInventory)
    })
    return () => {
      controller.abort()
      window.clearTimeout(refreshTimer)
      window.clearInterval(inventoryTimer)
      window.removeEventListener("focus", refreshInventory)
      document.removeEventListener("visibilitychange", refreshInventory)
    }
  }, [userId, revision, page])

  function quantity(id: string, value: number) {
    setCart(previous => {
      const quantities = { ...previous.quantities }
      if (value > 0) quantities[id] = value
      else delete quantities[id]
      return { attempt: crypto.randomUUID(), quantities }
    })
  }

  async function act(work: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage("")
    const action = document.activeElement?.closest("button") ?? null
    try { await work() } catch (error) {
      shake(action)
      setMessage(error && typeof error === "object" && "message" in error ? String(error.message) : "Request failed. Try again.")
    } finally {
      setRevision(n => n + 1)
      setBusy(false)
    }
  }

  const dialog = useRef<HTMLDialogElement>(null)
  const [confirmation, setConfirmation] = useState<{order: Order; decision: OrderDecision} | null>(null)
  function resolveOrder(order: Order, decision: OrderDecision) {
    setConfirmation({ order, decision })
    dialog.current?.showModal()
  }
  function confirmOrder() {
    if (!confirmation || busy) return
    const { order, decision } = confirmation
    dialog.current?.close()
    void act(async () => {
      const { error } = await supabase!.rpc("resolve_store_order", { order_id: order.id, decision })
      if (error) throw error
      setOrders(previous => previous.map(row => row.id === order.id ? { ...row, status: decision } : row))
      setMessage("Order " + decision + ".")
    })
  }

  const storefront = useRef<HTMLElement>(null)
  const item = isProduct ? products.find(product => product.id === page.slice(8)) : undefined
  const chartPath = item && inventory.find(row => row.product_id === item.id)?.size_chart_path
  const size = item && (isOneSize(item.id) ? "M" : selected[item.id])
  const variant = item?.id + "|" + size
  const available = size ? item?.sizeStock?.[size] ?? 0 : 0
  const instantKey = Object.keys(instant?.quantities ?? {})[0] ?? ""
  const instantVariant = splitVariant(instantKey)
  const instantItem = products.find(product => product.id === instantVariant.product)
  const instantStock = instantVariant.size ? instantItem?.sizeStock?.[instantVariant.size] ?? 0 : 0
  const isStorePage = isProduct || isShop || ["checkout", "cart", "profile", "cart-checkout", "admin"].includes(page)
  const backLabel = page === "cart-checkout" ? "Back to cart" : page === "checkout" && instantItem ? "Back to item" : isProduct ? "Back to shop" : "Back to home"
  const backHref = page === "cart-checkout" ? "#cart" : page === "checkout" && instantItem ? "#product/" + instantItem.id : isProduct ? "#" + (lastCollection.current ?? (item?.category === "Accessories" ? "shop-accessories" : item?.category === "Shorts" ? "shop-shorts" : "shop-shirts")) : "#top"
  async function savePhoto(id:string,slot:PhotoSlot,file:File) {
    const row=inventory.find(entry=>entry.product_id===id)
    if(!admin || !row || !supabase) throw new Error("Inventory unavailable.")
    const ext=({"image/png":"png","image/jpeg":"jpg","image/webp":"webp"} as Record<string,string>)[file.type]
    if(!ext || !file.size || file.size>5242880) throw new Error("Choose a PNG, JPG or WebP up to 5 MB.")
    const bucket=supabase.storage.from("product-images")
    const path="gallery/"+id+"/"+crypto.randomUUID()+"."+ext
    const upload=await bucket.upload(path,file)
    if(upload.error) throw new Error(upload.error.message)
    const previous=row.photo_paths ?? {}
    const paths={...previous,[slot]:path}
    const result=await supabase.from("product_prices").update({photo_paths:paths}).eq("product_id",id).eq("photo_paths",JSON.stringify(previous)).select("product_id").maybeSingle()
    if(result.error || !result.data){
      await bucket.remove([path]);setRevision(n=>n+1)
      throw new Error(result.error?.message ?? "Photos changed. Please retry.")
    }
    setInventory(rows=>rows.map(entry=>entry.product_id===id?{...entry,photo_paths:paths}:entry))
    if(previous[slot]) await bucket.remove([previous[slot]!])
  }
  return <PhotoEditor.Provider value={admin?savePhoto:null}><main ref={storefront} className="flex flex-1 flex-col">
    {customer && userId && <CustomerChat products={products} customerId={userId} />}
    <dialog ref={dialog} aria-labelledby="order-confirm-title" aria-describedby="order-confirm-copy"
      onClose={() => setConfirmation(null)} className="fixed inset-0 m-auto w-[min(25rem,92vw)] rounded-2xl border border-white/15 bg-[#191919] p-6 text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">Order #{confirmation?.order.id.slice(0,8)}</p>
      <h2 id="order-confirm-title" className="mt-3 text-2xl font-semibold">{confirmation?.decision === "cancelled" ? "Cancel this order?" : "Complete this order?"}</h2>
      <p id="order-confirm-copy" className="mt-2 text-sm leading-relaxed text-neutral-300">{confirmation?.decision === "cancelled" ? "The items will return to stock. You can find the cancelled order in purchase history." : "This marks the order as fulfilled and records it in purchase history."}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button autoFocus className="rounded-full border border-white/25 px-4 py-2 text-sm" onClick={() => dialog.current?.close()}>{confirmation?.decision === "cancelled" ? "Keep order" : "Go back"}</button>
        <button data-action={confirmation?.decision==="cancelled"?"danger":undefined} className="rounded-full bg-[#bc102b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#990e24]" onClick={confirmOrder}>{confirmation?.decision === "cancelled" ? "Cancel order" : "Mark complete"}</button>
      </div>
    </dialog>
    {mainLinks && createPortal(<>
      {isStorePage && <a className={admin ? "inline-flex min-h-11 items-center gap-1 text-xs" : "page-back"} aria-label={backLabel} title={backLabel} href={backHref}><ArrowLeft size={20} aria-hidden="true" />{admin && backLabel}</a>}
      <a href="#shop" className="home-collection-link link-hover">{site.collection}</a>
    </>, mainLinks)}
    {navHost && admin && page !== "admin" && createPortal(
      <a className="admin-shortcut" href="#admin" aria-label="Admin dashboard" title="Admin dashboard">
        <LayoutDashboard size={17} aria-hidden="true"/><span>Dashboard</span>
      </a>, navHost)}
    {navHost && customer && createPortal(<div role="group" aria-label="Shop navigation" className="account-links">
      <a aria-current={page==="cart"||page==="cart-checkout"?"page":undefined} className="account-icon" title={"Cart (" + count + ")"} href="#cart">
        <ShoppingBag size={20} strokeWidth={1.8} aria-hidden="true" />
        <span className="sr-only">Cart ({count})</span>
        {count > 0 && <span aria-hidden="true" className="account-count">{count > 99 ? "99+" : count}</span>}
      </a>
      <a aria-current={page==="profile"?"page":undefined} className="account-icon" title="Profile" href="#profile">
        <UserRound size={20} strokeWidth={1.8} aria-hidden="true" />
        <span className="sr-only">Profile</span>
      </a>
    </div>, navHost)}
    {page === "admin" && admin ? <AdminDashboard resolveOrder={resolveOrder} products={catalog} inventory={inventory} customers={customers} orders={orders}
      busy={busy} loading={loadingDashboard} message={message} error={loadError} retry={() => setRevision(n => n + 1)}
      createProduct={(form) => void act(async () => {
        const data = new FormData(form)
        const pricing = productPricing(Number(data.get("price")), data.get("sale") ? Number(data.get("sale")) : null)
        const file = data.get("photo")
        const extensions: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }
        if (!(file instanceof File) || !extensions[file.type] || file.size > 5 * 1024 * 1024 || !file.size)
          throw new Error("Choose a PNG, JPEG or WebP image up to 5 MB.")
        const id = crypto.randomUUID()
        const path = id + "." + extensions[file.type]
        const bucket = supabase!.storage.from("product-images")
        const upload = await bucket.upload(path, file)
        if (upload.error) throw upload.error
        const name = String(data.get("name")).trim()
        const result = await supabase!.from("product_prices").insert({
          product_id: id, name, category: data.get("category"), description: String(data.get("description")).trim(),
          image_path: path, price: pricing.price, ...(pricing.original_price !== null ? {original_price:pricing.original_price} : {}),
          size_stock: Object.fromEntries(sizes.map(size => [size, Number(data.get(size))]))
        })
        if (result.error) {
          await bucket.remove([path])
          throw result.error
        }
        form.reset()
        setMessage(name + " added to the shop.")
      })}
      saveItem={(row, stock, regular, sale, chart, copy) => void act(async () => {
        const pricing = productPricing(regular, sale)
        const bucket = supabase!.storage.from("product-images")
        let path: string | undefined
        if (chart) {
          const extension = ({"image/png":"png","image/jpeg":"jpg","image/webp":"webp"} as Record<string,string>)[chart.type]
          if (!extension || !chart.size || chart.size > 5242880) throw new Error("Choose a PNG, JPG or WebP image up to 5 MB.")
          path = "size-charts/" + row.product_id + "/" + crypto.randomUUID() + "." + extension
          const upload = await bucket.upload(path, chart)
          if (upload.error) throw upload.error
        }
        let update = supabase!.from("product_prices").update({ ...copy, ...(path ? {size_chart_path:path} : {}), ...(typeof stock === "number" ? {stock} : {size_stock:stock}), price:pricing.price,
          ...(row.original_price !== undefined || sale !== null ? {original_price:pricing.original_price} : {}) })
          .eq("product_id", row.product_id).eq("price", row.price)
        if (copy.name !== undefined) update = row.name == null ? update.is("name", null) : update.eq("name", row.name)
        if (copy.description !== undefined) update = row.description == null ? update.is("description", null) : update.eq("description", row.description)
        if (row.original_price !== undefined) update = row.original_price === null ? update.is("original_price", null) : update.eq("original_price", row.original_price)
        if (path) update = row.size_chart_path ? update.eq("size_chart_path", row.size_chart_path) : update.is("size_chart_path", null)
        const guarded = row.size_stock ? update.eq("size_stock", JSON.stringify(row.size_stock)) : update.eq("stock", row.stock)
        const result = await guarded.select("product_id").maybeSingle()
        if (path && (result.error || !result.data)) await bucket.remove([path])
        if (result.error) throw result.error
        if (!result.data) throw new Error("Inventory changed. Review the latest values and try again.")
        if (path && row.size_chart_path) await bucket.remove([row.size_chart_path])
        setMessage(productName(row.product_id) + " saved.")
      })}
      deleteCustomer={person => {
        if (!window.confirm("Permanently delete the account for " + person.email + "? Their order records will be kept.")) return
        void act(async () => {
          const { error } = await supabase!.rpc("delete_store_customer", { customer: person.id })
          if (error) throw error
          setMessage("Customer account deleted.")
        })
      }} /> : !isStorePage ? <>
        <ClothingRailHeroDemo items={rack("Tops", site.firstTop)} shorts={rack("Shorts", site.firstBottom)}>
          {site.looks.length > 0 && <ShopLooks products={products} cart={cart.quantities} admin={Boolean(admin)} customer={customer} quantity={quantity} signIn={signIn} />}
        </ClothingRailHeroDemo>
      </> :
      <div key={isShop ? "collection" : page} className={isShop?"collection-film":""}>{isShop && <div className="collection-backdrop" aria-hidden="true">{site.shopPhoto ? <img src={site.shopPhoto} alt="" /> : <video poster="/manila-street-life-poster.jpg" src="/manila-street-life.mp4" muted autoPlay={!matchMedia("(prefers-reduced-motion: reduce)").matches} playsInline loop />}</div>}<section className={"mx-auto grid w-full grid-cols-1 gap-4 px-4 py-5 sm:gap-5 sm:px-5 sm:py-8 " + (isShop ? "max-w-7xl" : "shop-enter max-w-5xl")}>
        <h1 className={"text-3xl font-semibold tracking-tight" + (isProduct && item ? " product-name" : "")}>{isProduct ? item?.name ?? "Item unavailable" : { shop: site.collection, "shop-shirts": "Tops", "shop-shorts": "Bottoms", "shop-accessories": "Accessories", checkout: "Checkout", cart: "Your cart", profile: "Profile", "cart-checkout": "Checkout", admin: "Admin dashboard" }[page]}</h1>
        {message && <p role="status" className="rounded-lg border px-4 py-3">{message}</p>}
        {loadError && <p role="alert">{loadError} <button className="link-hover" onClick={() => setRevision(n => n + 1)}>Retry</button></p>}
        {isShop && <nav aria-label="Shop categories" className="flex flex-wrap gap-2">
          {Object.entries({shop: "All", "shop-shirts": "Tops", "shop-shorts": "Bottoms", "shop-accessories": "Accessories"}).map(([route, label]) =>
            <a key={route} href={"#" + route} aria-current={page === route ? "page" : undefined}
              className="shop-category px-4 py-2 text-sm font-semibold">{label}</a>)}
        </nav>}
        {isShop && !admin && <form role="search" className="flex flex-wrap gap-2" onSubmit={event => event.preventDefault()}>
          <input type="search" aria-label="Search products" placeholder="Search products" className={field + " min-w-0 flex-1 text-foreground sm:max-w-sm"} value={query} onChange={event => setQuery(event.target.value)} />
          <button type="submit" className={button}>Search</button>
          {query && <button type="button" className={link} onClick={() => setQuery("")}>Clear</button>}
        </form>}
        {isShop && query && <p role="status">{matches.length} {matches.length === 1 ? "product" : "products"} found for “{query}”.</p>}
        {isShop && categories.filter(category => matches.some(item => item.category === category)).map(category => <section key={category} className="grid gap-4">
          {categories.length > 1 && <h2 className="text-2xl font-semibold">{category === "Shorts" ? "Bottoms" : category}</h2>}
          <div className="collection-grid grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-4 lg:grid-cols-3">{matches.filter(item => item.category === category).map(product =>
            <CollectionItem key={product.id} product={product} accessory={product.category === "Accessories"} square={product.category !== "Tops"} />)}</div></section>)}
        {item && <article className="grid gap-8 md:grid-cols-2">
          <ProductGallery key={scrollPage} item={item}/>
          <div className="grid content-start gap-5">
            <p className="text-xl font-semibold"><Price current={item.tag} original={item.originalTag} /></p>
            <TeeColorTags value={item.id} onChange={id => {
                  const next = "product/" + id
                  window.history.replaceState(null, "", "#" + next)
                  setPage(next)
                  setMessage("")
                }} />
            <p>{item.description}</p>
            <ul className="list-inside list-disc text-sm text-muted-foreground">{item.details?.map(detail => <li key={detail}>{detail}</li>)}</ul>
            <div aria-live="polite" className="empty:hidden"><StockLabel quantity={size ? item.sizeStock?.[size] ?? null : item.confirmedStock} /></div>
            {isOneSize(item.id) ? <p className="text-sm font-semibold">One size</p> : <fieldset className="flex gap-2"><legend className="mb-1.5 text-sm">Size</legend>{sizes.map(s=><button key={s} disabled={!item.sizeStock?.[s]} aria-pressed={size===s} className="product-size rounded border px-2 py-1 disabled:opacity-70 aria-pressed:bg-neutral-700 aria-pressed:text-primary-foreground" onClick={()=>setSelected({...selected,[item.id]:s})}>{s}</button>)}</fieldset>}
            {(!userId || customer) && <button className={button} disabled={!item.stock || (cart.quantities[variant] ?? 0) >= available}
              onClick={event => { if (!userId) { signIn(); return } quantity(variant, (cart.quantities[variant] ?? 0) + 1); flyToCart(event.currentTarget, item.image); setMessage(item.name + " added to cart.") }}>
              {!inventory.length ? "Stock unavailable" : !item.stock ? "Out of stock" : !size ? "Choose a size" : !userId ? "Sign in to add" : (cart.quantities[variant] ?? 0) >= available ? "All available stock in cart" : "Add to cart"}
            </button>}
            {(!userId || customer) && <button className={button} disabled={!size || available < 1} onClick={() => {
              if (!userId) { signIn(); return }
              const purchase = { attempt: crypto.randomUUID(), quantities: { [variant]: 1 } }
              setInstant(purchase)
              try { sessionStorage.setItem(key + "-checkout", JSON.stringify(purchase)) } catch { /* In-memory checkout. */ }
              window.location.hash = "checkout"
            }}>Buy now</button>}
            {(item.category !== "Accessories" || chartPath) && <details className="border-y py-4">
              <summary className="cursor-pointer font-semibold">Size chart</summary>
              <div className="mt-3 overflow-x-auto">
                {chartPath && supabase ? <img src={supabase.storage.from("product-images").getPublicUrl(chartPath).data.publicUrl} alt={item.name + " size chart"} className="h-auto max-w-full rounded" /> : <table aria-label="Garment width and length by size" className="w-full min-w-80 border-collapse bg-white text-center text-sm font-bold text-black tabular-nums [&_td]:border [&_th]:border [&_th]:py-2 [&_td]:border-black [&_th]:border-black">
                  <thead><tr><th scope="col">SIZE</th>{["S","M","L","XL","2XL","3XL"].map(size => <th key={size} scope="col">{size}</th>)}</tr></thead>
                  <tbody>
                    <tr><th scope="row">WIDTH</th>{[19,20,21,22,23,24].map(width => <td key={width}>{width}</td>)}</tr>
                    <tr><th scope="row">LENGTH</th>{[21,22,23,24,25,26].map(length => <td key={length}>{length}</td>)}</tr>
                  </tbody>
                </table>}
              </div>
            </details>}
          </div>
        </article>}
        {page === "profile" && customer && userId && <div className="profile-settings grid w-full min-w-0 max-w-2xl gap-4">
          <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 sm:px-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-yellow-300/10 text-yellow-300"><UserRound size={20} aria-hidden/></span>
            <dl className="min-w-0"><dt className="text-xs text-neutral-400">Account email</dt><dd className="break-all font-medium">{email}</dd></dl>
          </div>
          <DeliveryAddress userId={userId} />
        </div>}
        {page === "checkout" && customer && (instant && instantItem ? <article className="receipt-card">
          <header className="receipt-heading"><span>RESULT · ORDER RECEIPT</span><span>#{instant.attempt.slice(0,8).toUpperCase()}</span></header>
          <div className="receipt-product">
            <img src={instantItem.image} alt="" />
            <div className="min-w-0"><h2>{instantItem.name}</h2><p>{sizeLabel(instantVariant.product,instantVariant.size)} · Qty 1</p></div>
            <strong>{instantItem.tag}</strong>
          </div>
          <div className="receipt-total"><span>Total due</span><strong>{instantItem.tag}</strong></div>
          {!instantStock && <p className="text-sm text-red-400">This size is currently unavailable.</p>}
          <DeliveryAddress userId={userId!} locked={busy}>
            <button className={button + " receipt-submit"} disabled={busy || !instantStock} onClick={() => void act(async () => {
              const { error } = await supabase!.rpc("place_store_order", { cart: instant.quantities, attempt: instant.attempt })
              if (error) throw error
              setInstant(null)
              try { sessionStorage.removeItem(key + "-checkout") } catch { /* In-memory checkout. */ }
              finishCheckout()
            })}>{busy ? "Placing order…" : "Place order"}</button>
          </DeliveryAddress>
        </article> : <p>Select an item and size to check out. <a href="#shop">Browse collection</a></p>)}        {(page === "cart" || page === "cart-checkout") && customer && <>
          {!count && <p>Your cart is empty. <a className="link-hover" href="#shop">Browse the collection</a></p>}
          {Object.entries(cart.quantities).map(([id, qty]) => {
            const {product,size}=splitVariant(id)
            const entry = inventory.find(item => item.product_id === product)
            const row=entry && {...entry,stock:size ? entry.size_stock?.[size] ?? 0 : 0}
            return <div key={id} className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
              <div className="flex items-center gap-3">{catalog.find(p=>p.id===product)?.image && <img src={catalog.find(p=>p.id===product)?.image} alt="" className="size-20 rounded-lg bg-neutral-200 object-contain p-1"/>}<div><strong>{productName(product) + " · " + sizeLabel(product,size)}</strong>
                <p>{row ? formatPeso(row.price) + " each " : "Stock unavailable"}<StockLabel quantity={row?.size_stock?.[size ?? "M"] ?? row?.stock ?? null} /></p>
                {row && qty > row.stock && <p className="text-sm text-destructive">Reduce the quantity or remove this item to place your order.</p>}
              </div>
              </div>{page === "cart" && <div className="flex items-center gap-3"><button aria-label={"Decrease quantity of " + productName(product) + " · " + sizeLabel(product,size)} disabled={busy} className={field} onClick={() => quantity(id, qty - 1)}>−</button>
                {qty}<button aria-label={"Increase quantity of " + productName(product) + " · " + sizeLabel(product,size)} disabled={busy || qty >= (row?.stock ?? 0)} className={field} onClick={() => quantity(id, qty + 1)}>+</button>
                <button data-action="danger" disabled={busy} className={link} onClick={() => quantity(id, 0)}>Remove</button></div>}
            </div>
          })}
          {count > 0 && inventory.length > 0 && (page === "cart"
            ? <button className={button} disabled={!cartAvailable} onClick={()=>{window.location.hash="cart-checkout"}}>Checkout</button>
            : <article className="receipt-card">
              <header className="receipt-heading"><span>RESULT · ORDER RECEIPT</span><span>{count} {count===1?"ITEM":"ITEMS"}</span></header>
              <div className="receipt-items">{Object.entries(cart.quantities).map(([id,qty])=>{const {product,size}=splitVariant(id);const row=inventory.find(entry=>entry.product_id===product);const image=catalog.find(entry=>entry.id===product)?.image;return <div key={id} className="receipt-product">
                {image && <img src={image} alt="" />}
                <div className="min-w-0"><strong>{productName(product)}</strong><p>{sizeLabel(product,size)} · Qty {qty}</p></div>
                <strong>{formatPeso(qty*(row?.price??0))}</strong>
              </div>})}</div>
              <div className="receipt-total"><span>Total due</span><strong>{formatPeso(Object.entries(cart.quantities).reduce((sum,[k,q])=>sum+q*(inventory.find(row=>row.product_id===splitVariant(k).product)?.price??0),0))}</strong></div>
              <DeliveryAddress userId={userId!} locked={busy}><button className={button+" receipt-submit"} disabled={busy||!cartAvailable} onClick={()=>void act(async()=>{
                const {error}=await supabase!.rpc("place_store_order",{cart:cart.quantities,attempt:cart.attempt})
                if(error) throw error
                setCart(emptyCart());finishCheckout()
              })}>{busy?"Placing order…":"Place order"}</button></DeliveryAddress>
            </article>)}        </>}
        {page === "admin" && !admin && <p>Administrator access required.</p>}
        {personalPage && !userId && <button className={button} onClick={signIn}>Sign in</button>}
      </section></div>}
  </main></PhotoEditor.Provider>
}

// Use the same authenticated upload and insert permissions as Add product.
// The fixed ID makes simultaneous dashboard visits safe without overwriting stock.
async function registerCamoSprint() {
  const item = STORE_ITEMS.find(product => product.id === camoSprintId)
  if (!supabase || !item?.image) throw new Error("Missing Camo Sprint configuration")
  const photo = new Image()
  photo.src = item.image
  await photo.decode()
  const canvas = document.createElement("canvas")
  canvas.width = photo.naturalWidth
  canvas.height = photo.naturalHeight
  const context = canvas.getContext("2d")
  if (!context) throw new Error("No canvas context")
  context.drawImage(photo, 0, 0)
  const file = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"))
  if (!file) throw new Error("Image export failed")
  const path = camoSprintId + ".png"
  const bucket = supabase.storage.from("product-images")
  const upload = await bucket.upload(path, file)
  if (upload.error && !await bucket.exists(path).then(result => result.data)) throw upload.error
  const result = await supabase.from("product_prices").insert({
    product_id: camoSprintId, image_path: path, category: "Tops",
    name: item.name, description: item.description, price: catalogPrices.camoSprint,
    size_stock: { S: 0, M: 0, L: 0, XL: 0 },
  })
  if (result.error && result.error.code !== "23505") throw result.error
  const { data, error } = await supabase.from("product_prices").select("*").eq("product_id", camoSprintId).single()
  if (error || !data) throw error
  return data
}
