import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft } from "lucide-react"
import ClothingRailHeroDemo, { RAIL_DEMO_ITEMS } from "./demo"
import { supabase } from "@/lib/supabase"
import AdminDashboard, { type Customer, type Inventory, type Order } from "./admin-dashboard"

type Cart = { attempt: string; quantities: Record<string, number> }
const productName = (id: string) => RAIL_DEMO_ITEMS.find(item => item.id === id)?.name ?? id
const money = (price: number) => price.toLocaleString("en-US", { style: "currency", currency: "USD" })
const button = "rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
const link = "rounded px-2 py-2 text-sm underline-offset-4 hover:underline"
const field = "rounded-lg border bg-background px-3 py-2"
const emptyCart = (): Cart => ({ attempt: crypto.randomUUID(), quantities: {} })

function readCart(key: string): Cart {
  try {
    const cart = JSON.parse(localStorage.getItem(key) ?? "null")
    if (cart && typeof cart.attempt === "string" && cart.quantities && !Array.isArray(cart.quantities)
      && typeof cart.quantities === "object" && Object.entries(cart.quantities).every(([id, n]) =>
        RAIL_DEMO_ITEMS.some(item => item.id === id) && typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 999999)) return cart
  } catch { /* A new cart also works with storage disabled. */ }
  return emptyCart()
}

export default function Store({ userId, signIn, navHost }: { userId: string | null; signIn: () => void; navHost: HTMLElement | null }) {
  const [requestedPage, setPage] = useState(window.location.hash.slice(1))
  const [admin, setAdmin] = useState<boolean | null>(null)
  const customer = Boolean(userId) && admin === false
  const personalPage = requestedPage === "cart" || requestedPage === "orders"
  const page = userId && personalPage && !customer ? (admin ? "admin" : "collection") : requestedPage
  const [inventory, setInventory] = useState<Inventory[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [revision, setRevision] = useState(0)
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const [message, setMessage] = useState("")
  const [loadError, setLoadError] = useState("")
  const [busy, setBusy] = useState(false)
  const key = "clothing-cart-" + userId
  const [cart, setCart] = useState(() => readCart(key))
  const count = Object.values(cart.quantities).reduce((sum, qty) => sum + qty, 0)
  const cartAvailable = Object.entries(cart.quantities).every(([id, qty]) =>
    qty <= (inventory.find(row => row.product_id === id)?.stock ?? 0))
  const products = useMemo(() => RAIL_DEMO_ITEMS.map(item => {
    const row = inventory.find(row => row.product_id === item.id)
    return { ...item, tag: row ? money(row.price) : item.tag, stock: row?.stock ?? 0 }
  }), [inventory])

  useEffect(() => {
    const navigate = () => { setPage(window.location.hash.slice(1)); setMessage("") }
    window.addEventListener("hashchange", navigate)
    return () => window.removeEventListener("hashchange", navigate)
  }, [])
  useEffect(() => {
    if (page === "shop") window.scrollTo(0, 0)
  }, [page])
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(cart)) } catch { /* Session-only cart. */ }
  }, [cart, key])
  useEffect(() => {
    const client = supabase
    if (!client) return
    const controller = new AbortController()
    const signal = controller.signal
    async function load() {
      if (!client) return
      if (page === "admin") setLoadingDashboard(true)
      const [stock, role] = await Promise.all([
        client.from("product_prices").select("product_id,stock,price").abortSignal(signal),
        userId ? client.from("store_admins").select("user_id").eq("user_id", userId).abortSignal(signal).maybeSingle() : null,
      ])
      if (signal.aborted) return
      setLoadError(stock.error || role?.error ? "Store data could not be loaded." : "")
      setInventory(stock.data ?? [])
      const privileged = Boolean(role?.data)
      setAdmin(role?.error ? null : privileged)
      if (userId && ((page === "orders" && !role?.error && !privileged) || (page === "admin" && privileged))) {
        let query = client.from("store_orders").select("id,user_id,created_at,items,total").order("created_at", { ascending: false })
        if (page === "orders") query = query.eq("user_id", userId)
        const [history, accounts] = await Promise.all([
          query.abortSignal(signal),
          page === "admin" ? client.rpc("store_accounts").abortSignal(signal) : null,
        ])
        if (signal.aborted) return
        if (history.error || accounts?.error) setLoadError("Account or order data could not be loaded.")
        setOrders(history.data ?? [])
        setCustomers(accounts?.data ?? [])
      }
      if (page === "admin") setLoadingDashboard(false)
    }
    void load()
    return () => controller.abort()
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
    try { await work() } catch (error) {
      setMessage(error && typeof error === "object" && "message" in error ? String(error.message) : "Request failed. Try again.")
    } finally {
      setRevision(n => n + 1)
      setBusy(false)
    }
  }

  const isStorePage = ["shop", "cart", "orders", "admin"].includes(page)
  return <main className="flex flex-1 flex-col">
    {navHost && createPortal(<nav aria-label="Shop navigation" className={"grid items-center gap-2 border-t px-3 py-1 sm:px-6 " + (page === "shop" ? "grid-cols-[auto_1fr] sm:grid-cols-[1fr_auto_1fr]" : "justify-items-center")}>
      {page === "shop" && <a href="#top" className="group inline-flex min-h-10 items-center gap-2 justify-self-start rounded py-2 text-sm hover:underline"><ArrowLeft size={16} aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:-translate-x-1" />Back to home</a>}
      <div className={"flex flex-wrap items-center gap-x-3 " + (page === "shop" ? "justify-end sm:justify-center" : "justify-center")}>
      <a className={link} href="#shop">Shop</a>
      {customer && <><a className={link} href="#cart">Cart ({count})</a><a className={link} href="#orders">My orders</a></>}
      {admin && <a className={link} href="#admin">Admin dashboard</a>}
      </div>
    </nav>, navHost)}
    {page === "admin" && admin ? <AdminDashboard inventory={inventory} customers={customers} orders={orders}
      busy={busy} loading={loadingDashboard} message={message} error={loadError} retry={() => setRevision(n => n + 1)}
      saveItem={(row, stock, price) => void act(async () => {
        const result = await supabase!.from("product_prices").update({ stock, price })
          .eq("product_id", row.product_id).eq("stock", row.stock).eq("price", row.price).select("product_id").maybeSingle()
        if (result.error) throw result.error
        if (!result.data) throw new Error("Inventory changed. Review the latest values and try again.")
        setMessage(productName(row.product_id) + " saved.")
      })}
      deleteCustomer={person => {
        if (!window.confirm("Permanently delete the account for " + person.email + "? Their order records will be kept.")) return
        void act(async () => {
          const { error } = await supabase!.rpc("delete_store_customer", { customer: person.id })
          if (error) throw error
          setMessage("Customer account deleted.")
        })
      }} /> : !isStorePage ? <ClothingRailHeroDemo items={products} /> :
      <section className="mx-auto grid w-full max-w-5xl gap-5 px-5 py-8">
        <h1 className="text-3xl font-semibold tracking-tight">{{ shop: "Shop the collection", cart: "Your cart", orders: "My orders", admin: "Admin dashboard" }[page]}</h1>
        {message && <p role="status" className="rounded-lg border px-4 py-3">{message}</p>}
        {loadError && <p role="alert">{loadError} <button className="underline" onClick={() => setRevision(n => n + 1)}>Retry</button></p>}
        {page === "shop" && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{products.map(item =>
          <article key={item.id} className="grid content-start gap-3 rounded-xl border p-4">
            <img src={item.image?.replace(/^\/public\//, "/")} alt="" className="h-40 w-full rounded-lg bg-muted object-contain" />
            <h2 className="font-semibold">{item.name}</h2><p>{item.tag}</p>
            {item.stock > 0 && <p className="text-sm text-muted-foreground">{item.stock} in stock</p>}
            {(!userId || customer) && <button className={button} disabled={!item.stock || (cart.quantities[item.id] ?? 0) >= item.stock}
              onClick={() => { if (!userId) { signIn(); return } quantity(item.id, (cart.quantities[item.id] ?? 0) + 1); setMessage(item.name + " added to cart.") }}>
              {!inventory.length ? "Stock unavailable" : !item.stock ? "Out of stock" : !userId ? "Sign in to add" : (cart.quantities[item.id] ?? 0) >= item.stock ? "All available stock in cart" : "Add to cart"}
            </button>}
          </article>)}</div>}
        {page === "cart" && customer && <>
          {!count && <p>Your cart is empty. <a className="underline" href="#shop">Browse the collection</a></p>}
          {Object.entries(cart.quantities).map(([id, qty]) => {
            const row = inventory.find(item => item.product_id === id)
            return <div key={id} className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
              <div><strong>{productName(id)}</strong>
                <p>{row ? money(row.price) + " each · " + row.stock + " in stock" : "Stock unavailable"}</p>
                {row && qty > row.stock && <p className="text-sm text-destructive">Reduce the quantity or remove this item to place your order.</p>}
              </div>
              <div className="flex items-center gap-3"><button aria-label={"Decrease quantity of " + productName(id)} disabled={busy} className={field} onClick={() => quantity(id, qty - 1)}>−</button>
                {qty}<button aria-label={"Increase quantity of " + productName(id)} disabled={busy || qty >= (row?.stock ?? 0)} className={field} onClick={() => quantity(id, qty + 1)}>+</button>
                <button disabled={busy} className={link} onClick={() => quantity(id, 0)}>Remove</button></div>
            </div>
          })}
          {count > 0 && inventory.length > 0 && <><strong>Total {money(inventory.reduce((sum, item) => sum + item.price * (cart.quantities[item.product_id] ?? 0), 0))}</strong>
            <button className={button} disabled={busy || !cartAvailable} onClick={() => void act(async () => {
              const { error } = await supabase!.rpc("place_store_order", { cart: cart.quantities, attempt: cart.attempt })
              if (error) throw error
              setCart(emptyCart()); setMessage("Order placed. You can find it in My orders.")
            })}>{busy ? "Placing order…" : "Place order"}</button></>}
        </>}
        {page === "orders" && customer && <>
          {!orders.length && !loadError && <p>No orders yet.</p>}
          {orders.filter(order => order.user_id === userId).map(order =>
            <article key={order.id} className="grid gap-2 rounded-xl border p-4">
              <strong>Order {order.id.slice(0, 8)} · {money(order.total)}</strong>
              <p className="text-sm">{new Date(order.created_at).toLocaleString()}</p>
              <ul>{order.items.map(item => <li key={item.product_id}>{productName(item.product_id)} × {item.quantity} · {money(item.price * item.quantity)}</li>)}</ul>
            </article>)}
        </>}
        {page === "admin" && !admin && <p>Administrator access required.</p>}
        {(page === "cart" || page === "orders") && !userId && <button className={button} onClick={signIn}>Sign in</button>}
      </section>}
  </main>
}
