import WebsiteEditor from "./website-editor"
import {ReplacePhoto,photoSlots,type PhotoSlot} from "./product-photo"
import { BannerEditor } from "./store-banner"
import { supabase } from "@/lib/supabase"
import StockLabel from "./stock-label"
import { AdminInbox, UnreadBadge, useUnreadCounts } from "./store-chat"
import { formatPeso } from "@/lib/money"
import { isOneSize, sizeLabel, sizes, type SizeStock, type Size } from "@/lib/sizes"
import { Website } from "./website"
import { useContext, useState } from "react"
import { PanelsTopLeft, ArrowLeft, Boxes, MessageCircle, ClipboardList, PackageOpen, Search, Users } from "lucide-react"
import type { RailGarment } from "./ui/product-rail-gallery"

export type Inventory = { photo_paths?:Partial<Record<PhotoSlot,string>>; size_chart_path?: string | null; inventory_edited_at?: string | null; original_price?: number | null; product_id: string; price: number; stock: number; size_stock?: SizeStock; name?: string; category?: string; image_path?: string; description?: string }
export type Customer = { id: string; email: string; last_sign_in_at: string | null; is_admin: boolean }
export type OrderDecision = "completed" | "cancelled"
export type Order = { shipping_address?: import("./delivery-address").Address | null; status?: "pending" | OrderDecision; resolved_at?: string | null; id: string; user_id: string | null; created_at: string; total: number; items: { product_id: string; size?: Size; quantity: number; price: number }[] }
type Props = {
  resolveOrder: (order: Order, decision: OrderDecision) => void
  products: (RailGarment & { category: string })[]
  createProduct: (form: HTMLFormElement) => void
  inventory: Inventory[]; customers: Customer[]; orders: Order[]; busy: boolean; loading: boolean
  message: string; error: string; retry: () => void
  saveItem: (row: Inventory, stock: SizeStock | number, price: number, sale: number | null, chart: File | null, copy: { name?: string; description?: string }) => void
  deleteCustomer: (person: Customer) => void
}
const sections = [
  { name: "Inventory", icon: Boxes },
  { name: "Accounts", icon: Users },
  { name: "Messages", icon: MessageCircle },
  { name: "All purchases", icon: ClipboardList },
  { name: "Website", icon: PanelsTopLeft },
] as const
const field = "min-w-0 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-red-600"


export default function AdminDashboard({ resolveOrder, products, createProduct, inventory, customers, orders, busy, loading, message, error, retry, saveItem, deleteCustomer }: Props) {
  const { revision } = useContext(Website)
  const unread = useUnreadCounts()
  const unreadTotal = Array.from(unread.values()).reduce((sum, count) => sum + count, 0)
  const catalog = new Map(products.map(item => [item.id, item]))
  const [section, setSection] = useState<"Inventory" | "Accounts" | "All purchases" | "Messages" | "Website">("Inventory")
  const [query, setQuery] = useState("")
  const [outOnly, setOutOnly] = useState(false)
  const match = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase())
  const counts = { Inventory: inventory.length, Accounts: customers.length, "All purchases": orders.length }
  const emails = new Map(customers.map(person => [person.id, person.email]))
  const buyer = (order: Order) => order.user_id ? emails.get(order.user_id) || order.user_id : "Deleted account"
  const stockRows = inventory.filter(row => match(catalog.get(row.product_id)?.name ?? row.product_id) && (!outOnly || row.stock === 0))
    .sort((a, b) => {
      const first = a.inventory_edited_at ?? ""
      const second = b.inventory_edited_at ?? ""
      return first === second ? a.product_id.localeCompare(b.product_id) : first > second ? -1 : 1
    })
  const accountRows = customers.filter(person => match(person.email))
  const orderRows = orders.filter(order => match(order.id) || match(buyer(order)))
  const empty = section === "Inventory" ? !stockRows.length : section === "Accounts" ? !accountRows.length : !orderRows.length

  return <section className="admin-dashboard flex-1 px-3 py-5 text-foreground sm:px-6 sm:py-8">
    <div className="mx-auto grid max-w-6xl gap-5">
      <header className="py-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Admin dashboard</h1>
        <div className="mt-6 grid grid-cols-3 divide-x divide-[#525252] border-t border-[#525252] pt-4">
          {[
            { icon: Boxes, label: "Units in stock", total: inventory.reduce((n, row) => n + row.stock, 0) },
            { icon: Users, label: "Accounts", total: customers.length },
            { icon: ClipboardList, label: "Orders", total: orders.length },
          ].map(({ icon: Icon, label, total }) => {
            return <div key={label} className="px-3 first:pl-0 sm:px-6">
              <div className="flex items-center gap-2 text-sm text-[#d4d4d4]"><Icon size={16} aria-hidden="true" className="hidden sm:block" />{label}</div>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{loading || error ? "—" : total.toLocaleString()}</p>
            </div>
          })}
        </div>
      </header>
      <BannerEditor />
      <div className="dashboard-panel min-w-0">
        <nav aria-label="Dashboard sections" className="dashboard-tabs">
          {sections.map(({ name, icon: Icon }) => <button key={name} type="button" aria-pressed={section === name}
            onClick={() => { setSection(name); setQuery("") }}
            className="flex items-center justify-center gap-2">
            <Icon size={16} aria-hidden="true" className="hidden sm:block" />{name}{name === "Messages" && <UnreadBadge count={unreadTotal}/>}
          </button>)}
        </nav>
        <div className="p-4 sm:p-6">
          {section !== "Inventory" && <button type="button" aria-label="Back to inventory" title="Back to inventory" className="page-back mb-3" onClick={() => { setSection("Inventory"); setQuery("") }}><ArrowLeft size={22} aria-hidden="true" /></button>}
          <div hidden={section !== "Website"}><WebsiteEditor products={products}/></div>
          {section === "Messages" && <><h2 className="mb-3 text-2xl font-semibold">Messages</h2><AdminInbox unread={unread} customers={customers}/></>}
          <div hidden={section === "Messages" || section === "Website"} className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">{section} <span className="text-base font-normal text-muted-foreground">{!loading && !error && section !== "Messages" && section !== "Website" && counts[section]}</span></h2>
            <div className="flex max-w-full flex-wrap items-center gap-3">
              {section === "Inventory" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={outOnly} onChange={event => setOutOnly(event.target.checked)} className="accent-[#ffdf00]" />Out of stock only</label>}
              <label className="relative block w-full sm:w-48"><Search size={16} aria-hidden="true" className="absolute left-3 top-3 text-muted-foreground" />
                <input type="search" aria-label={"Search " + section} placeholder={section === "Inventory" ? "Find a product" : section === "Accounts" ? "Find an email" : "Order ID or email"} value={query} onChange={event => setQuery(event.target.value)} className={field + " pl-9"} />
              </label>
            </div>
          </div>
          {section === "All purchases" && <p className="mb-4 text-sm text-muted-foreground">Updates every 5 seconds · Newest purchases first</p>}
          {section === "Inventory" && <details className="dashboard-add mb-5 border px-4 py-3">
            <summary className="cursor-pointer font-semibold">Add product</summary>
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={event => { event.preventDefault(); createProduct(event.currentTarget) }}>
              <label>Product name<input className={field} name="name" maxLength={120} required /></label>
              <label>Category<select name="category" className={field}><option value="Tops">Tops</option><option value="Shorts">Bottoms</option><option value="Accessories">Accessories</option></select></label>
              <label>Original price (₱)<input className={field} name="price" type="number" min=".01" max="999999.99" step=".01" required /></label>
              <label>Sale price (₱, optional)<input className={field} name="sale" type="number" min=".01" max="999999.99" step=".01" /></label>
              <label>Product photo<input className={field} name="photo" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
              <label className="sm:col-span-2">Description<textarea name="description" className={field} maxLength={2000} /></label>
              <fieldset className="grid grid-cols-4 gap-2"><legend>Stock by size</legend>
                {sizes.map(size => <label key={size}>{size}<input className={field} type="number" name={size} min="0" max="999999" defaultValue={0} required /></label>)}</fieldset>
              <button disabled={busy} className="justify-self-start self-end rounded-full bg-neutral-800 px-5 py-2 text-primary-foreground disabled:opacity-50">Publish product</button>
            </form>
          </details>}
          {message && <p role="status" className="mb-3 rounded-lg border bg-muted px-3 py-2 text-sm">{message}</p>}
          {error && <p role="alert" className="mb-3 text-sm text-destructive">{error} <button onClick={retry} className="link-hover">Retry</button></p>}
          {loading && <p role="status" className="py-4 text-sm text-muted-foreground">Loading store data…</p>}
          {section !== "Messages" && section !== "Website" && empty && !loading && !error && <div className="grid justify-items-center gap-2 rounded-lg border border-dashed py-8 text-muted-foreground"><PackageOpen aria-hidden="true" /><p>No {section === "Inventory" ? "products" : (section === "All purchases" ? "purchases" : section.toLowerCase())} {query || (section === "Inventory" && outOnly) ? "match your filters." : "yet."}</p></div>}
          <div className="divide-y">
            {section === "Inventory" && stockRows.map(row => {
              const item = catalog.get(row.product_id)
              return <form key={row.product_id + ":" + JSON.stringify(row.size_stock ?? row.stock) + ":" + row.price + ":" + row.original_price + ":" + row.size_chart_path + ":" + row.name + ":" + row.description} onSubmit={event => {
                event.preventDefault()
                const fields = new FormData(event.currentTarget)
                const chart = fields.get("chart")
                const name = String(fields.get("productName") ?? "").trim()
                const description = String(fields.get("productDescription") ?? "").trim()
                saveItem(row, !row.size_stock ? Number(fields.get("stock")) : Object.fromEntries(sizes.map(size => [size, Number(fields.get(size))])) as SizeStock, Number(fields.get("price")), fields.get("sale") ? Number(fields.get("sale")) : null, chart instanceof File && chart.name ? chart : null, {
                  ...(name && name !== item?.name ? {name} : {}),
                  ...(fields.has("productDescription") && item && description !== (item.description ?? "") ? {description} : {}),
                })
              }} className="grid grid-cols-2 items-end gap-x-3 gap-y-4 py-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(12rem,1fr)_7rem_7rem_auto]">
                <div className="col-span-2 flex min-w-0 items-center gap-3 self-center sm:col-span-1">
                  <div className="relative grid size-16 shrink-0 place-items-center rounded-lg bg-[#eeeeee]">
                    <img src={item?.image?.replace(/^\/public\//, "/")} alt="" loading="lazy" className="size-full object-contain p-1" />
                    <div className="absolute -right-1 -bottom-1 z-10 h-8 w-8"><ReplacePhoto compact id={row.product_id} slot="Front"/></div>
                  </div>
                  <div><h3 className="font-medium">{item?.name ?? row.product_id}</h3>
                    <span className="text-sm"><StockLabel quantity={row.stock} showCount /></span>
                  </div>
                </div>
                {row.size_stock ? <fieldset className="col-span-2 grid grid-cols-4 gap-1 sm:col-span-1"><legend className="text-xs text-muted-foreground">Stock by size</legend>
                  {sizes.filter(size => !isOneSize(row.product_id) || size === "M").map(size => <label key={size} className="text-xs">{sizeLabel(row.product_id,size)}<input className={field + " px-1"} type="number" name={size} min="0" max="2147483647" required defaultValue={isOneSize(row.product_id) ? row.stock : row.size_stock?.[size]} /></label>)}
                </fieldset> : <label className="grid gap-1 text-sm">Total stock<input className={field} type="number" name="stock" min="0" max="2147483647" required defaultValue={row.stock} /></label>}
                <label className="grid gap-1 text-sm text-muted-foreground">Original price (₱)<input className={field} name="price" type="number" min=".01" max="999999.99" step=".01" required defaultValue={row.original_price ?? row.price} /></label>
                <label className="grid gap-1 text-sm text-muted-foreground">Sale price (₱)<input placeholder="Optional" className={field} name="sale" type="number" min=".01" max="999999.99" step=".01" defaultValue={row.original_price ? row.price : ""} /></label>
                <div className="col-span-full flex flex-wrap items-start gap-3 lg:row-start-2">

                  <details><summary className="cursor-pointer py-1 text-sm font-semibold">Edit product photos</summary><div className="mt-2 grid grid-cols-2 gap-3">{photoSlots.map(slot=><div key={slot}><p className="mb-1 text-xs text-muted-foreground">{slot}</p><ReplacePhoto id={row.product_id} slot={slot}/></div>)}</div></details>
                  {row.size_chart_path && supabase && <a href={supabase.storage.from("product-images").getPublicUrl(row.size_chart_path).data.publicUrl} target="_blank" rel="noreferrer" aria-label={"View saved size chart for " + (item?.name ?? row.product_id)}><img className="h-14 w-24 rounded border bg-white object-contain" src={supabase.storage.from("product-images").getPublicUrl(row.size_chart_path).data.publicUrl} alt="Saved size chart" loading="lazy"/></a>}
                  <details><summary className="cursor-pointer py-1 text-sm font-semibold">{row.size_chart_path ? "Edit size chart" : "Add size chart image"}</summary>
                    <label className="grid gap-1 text-xs text-muted-foreground">Choose image · PNG, JPG or WebP · max 5 MB<input className="max-w-full cursor-pointer file:mr-2 file:rounded file:border file:px-2 file:py-1 file:text-white" type="file" name="chart" accept="image/png,image/jpeg,image/webp" disabled={busy}/></label>
                  </details>
                </div>
                <button disabled={busy} aria-label={"Save " + (item?.name ?? row.product_id)} className="col-span-2 self-end lg:col-start-5 lg:row-start-1 rounded-lg bg-[#bc102b] px-4 py-2 text-sm font-medium text-white hover:bg-[#980b21] disabled:opacity-50 sm:col-span-1">Save</button>
              {item && <details className="col-span-full">
                  <summary className="cursor-pointer text-sm font-semibold">Edit name and description</summary>
                  {revision === null && <p className="mt-2 text-sm text-yellow-200">Waiting for website editor setup in Supabase.</p>}
                  <fieldset disabled={revision === null} className="mt-3 grid gap-3">
                    <label>Product name<input className={field} name="productName" required pattern=".*\S.*" maxLength={120} defaultValue={item.name}/></label>
                    <label>Description<textarea className={field} rows={3} name="productDescription" maxLength={2000} defaultValue={item.description ?? ""}/></label>
                    <button disabled={busy} className="justify-self-start rounded-full bg-yellow-300 px-4 py-2 text-sm font-semibold text-black">Save product</button>
                  </fieldset>
                </details>}
              </form>
            })}
            {section === "Accounts" && accountRows.map(person => <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0"><strong className="break-all">{person.email} <UnreadBadge count={unread.get(person.id) ?? 0}/></strong>
                <p className="mt-1 text-sm text-muted-foreground">{person.is_admin ? "Administrator" : "Customer"} · Last sign-in {person.last_sign_in_at ? new Date(person.last_sign_in_at).toLocaleString() : "—"}</p></div>
              {!person.is_admin && <button data-action="danger" disabled={busy} onClick={() => deleteCustomer(person)} className="rounded-lg border px-3 py-2 text-sm text-destructive hover:bg-destructive/10">Delete account</button>}
            </div>)}
            {section === "All purchases" && orderRows.map(order => <details key={order.id} className="my-3 rounded-lg border bg-neutral-900">
              <summary className="cursor-pointer rounded-lg px-4 py-3 hover:bg-muted">
                <span className="inline-flex flex-wrap items-center gap-2"><strong>Order #{order.id.slice(0, 8)}</strong><span className="purchase-status" data-status={order.status}>{order.status ?? "Recorded"}</span></span>
                <strong className="float-right ml-2 tabular-nums">{formatPeso(order.total)}</strong>
                <span className="mt-1 flex clear-both flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-neutral-400"><span className="break-all">{buyer(order)}</span><time dateTime={order.created_at}>{new Date(order.created_at).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}</time></span>
              </summary>
              <div className="grid gap-5 border-t px-4 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                {order.shipping_address && <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">Deliver to</h3>
                  <address className="break-words text-sm leading-relaxed not-italic"><strong>{order.shipping_address.first_name} {order.shipping_address.last_name}</strong><br/>
                    {order.shipping_address.street}, {order.shipping_address.barangay}<br/>
                    {order.shipping_address.city}, {order.shipping_address.region} {order.shipping_address.postal_code}<br/>{order.shipping_address.country}<br/>{order.shipping_address.phone}
                  </address></section>}
                <section className={order.shipping_address ? "" : "sm:col-span-2"}><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">Items</h3>
                  <ul className="divide-y">{order.items.map(item => <li key={item.product_id + (item.size ?? "")} className="flex justify-between gap-3 py-2 text-sm first:pt-0"><div><strong>{catalog.get(item.product_id)?.name ?? item.product_id}</strong><p className="text-neutral-400">{item.size && sizeLabel(item.product_id,item.size)+" · "}Qty {item.quantity}</p></div><span className="shrink-0 tabular-nums">{formatPeso(item.price * item.quantity)}</span></li>)}</ul>
                </section>
              </div>
              {order.status === "pending" && <div className="purchase-actions flex flex-wrap justify-end gap-2 border-t px-4 py-3">
                <button disabled={busy} onClick={() => resolveOrder(order, "completed")}>Mark complete</button>
                <button data-action="danger" disabled={busy} onClick={() => resolveOrder(order, "cancelled")}>Cancel order</button>
              </div>}
            </details>)}
          </div>
        </div>
      </div>
    </div>
  </section>
}
