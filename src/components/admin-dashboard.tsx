import { useState } from "react"
import { Boxes, ClipboardList, PackageOpen, Search, Users } from "lucide-react"
import { RAIL_DEMO_ITEMS } from "./demo"

export type Inventory = { product_id: string; price: number; stock: number }
export type Customer = { id: string; email: string; last_sign_in_at: string | null; is_admin: boolean }
export type Order = { id: string; user_id: string | null; created_at: string; total: number; items: { product_id: string; quantity: number; price: number }[] }
type Props = {
  inventory: Inventory[]; customers: Customer[]; orders: Order[]; busy: boolean; loading: boolean
  message: string; error: string; retry: () => void
  saveItem: (row: Inventory, stock: number, price: number) => void
  deleteCustomer: (person: Customer) => void
}
const sections = [
  { name: "Inventory", icon: Boxes },
  { name: "Accounts", icon: Users },
  { name: "Orders", icon: ClipboardList },
] as const
const field = "min-w-0 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-red-600"
const catalog = new Map(RAIL_DEMO_ITEMS.map(item => [item.id, item]))
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

export default function AdminDashboard({ inventory, customers, orders, busy, loading, message, error, retry, saveItem, deleteCustomer }: Props) {
  const [section, setSection] = useState<"Inventory" | "Accounts" | "Orders">("Inventory")
  const [query, setQuery] = useState("")
  const [outOnly, setOutOnly] = useState(false)
  const match = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase())
  const counts = { Inventory: inventory.length, Accounts: customers.length, Orders: orders.length }
  const emails = new Map(customers.map(person => [person.id, person.email]))
  const buyer = (order: Order) => order.user_id ? emails.get(order.user_id) || order.user_id : "Deleted account"
  const stockRows = inventory.filter(row => match(catalog.get(row.product_id)?.name ?? row.product_id) && (!outOnly || row.stock === 0))
  const accountRows = customers.filter(person => match(person.email))
  const orderRows = orders.filter(order => match(order.id) || match(buyer(order)))
  const empty = section === "Inventory" ? !stockRows.length : section === "Accounts" ? !accountRows.length : !orderRows.length

  return <section className="flex-1 bg-[#f4f4f4] px-3 py-5 text-foreground dark:bg-[#171717] sm:px-6 sm:py-8">
    <div className="mx-auto grid max-w-6xl gap-5">
      <header className="rounded-2xl bg-[#151515] p-5 text-[#ffffff] sm:p-8">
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
      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <nav aria-label="Dashboard sections" className="flex gap-1 border-b bg-[#eeeeee] p-2 dark:bg-[#262626]">
          {sections.map(({ name, icon: Icon }) => <button key={name} type="button" aria-pressed={section === name}
            onClick={() => { setSection(name); setQuery("") }}
            className={"flex flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-sm font-medium sm:flex-none sm:px-5 " + (section === name ? "bg-[#bc102b] text-white" : "hover:bg-card/70")}>
            <Icon size={16} aria-hidden="true" className="hidden sm:block" />{name}
          </button>)}
        </nav>
        <div className="p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">{section} <span className="text-base font-normal text-muted-foreground">{!loading && !error && counts[section]}</span></h2>
            <div className="flex max-w-full flex-wrap items-center gap-3">
              {section === "Inventory" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={outOnly} onChange={event => setOutOnly(event.target.checked)} className="accent-[#bc102b]" />Out of stock only</label>}
              <label className="relative block w-full sm:w-48"><Search size={16} aria-hidden="true" className="absolute left-3 top-3 text-muted-foreground" />
                <input type="search" aria-label={"Search " + section} placeholder={section === "Inventory" ? "Find a product" : section === "Accounts" ? "Find an email" : "Order ID or email"} value={query} onChange={event => setQuery(event.target.value)} className={field + " pl-9"} />
              </label>
            </div>
          </div>
          {message && <p role="status" className="mb-3 rounded-lg border bg-muted px-3 py-2 text-sm">{message}</p>}
          {error && <p role="alert" className="mb-3 text-sm text-destructive">{error} <button onClick={retry} className="underline">Retry</button></p>}
          {loading && <p role="status" className="py-4 text-sm text-muted-foreground">Loading store data…</p>}
          {empty && !loading && !error && <div className="grid justify-items-center gap-2 rounded-lg border border-dashed py-8 text-muted-foreground"><PackageOpen aria-hidden="true" /><p>No {section === "Inventory" ? "products" : section.toLowerCase()} {query || (section === "Inventory" && outOnly) ? "match your filters." : "yet."}</p></div>}
          <div className="divide-y">
            {section === "Inventory" && stockRows.map(row => {
              const item = catalog.get(row.product_id)
              return <form key={row.product_id + ":" + row.stock + ":" + row.price} onSubmit={event => {
                event.preventDefault()
                const fields = new FormData(event.currentTarget)
                saveItem(row, Number(fields.get("stock")), Number(fields.get("price")))
              }} className="grid grid-cols-2 items-center gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_auto]">
                <div className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
                  <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#eeeeee]">
                    <img src={item?.image?.replace(/^\/public\//, "/")} alt="" loading="lazy" className="size-full object-contain p-1" />
                  </div>
                  <div><h3 className="font-medium">{item?.name ?? row.product_id}</h3>
                    <span className={"text-sm " + (row.stock ? "text-muted-foreground" : "text-red-700 dark:text-red-400")}>{row.stock ? row.stock + " in stock" : "Out of stock"}</span>
                  </div>
                </div>
                <label className="grid gap-1 text-sm text-muted-foreground">Stock<input className={field} name="stock" type="number" min="0" max="2147483647" required defaultValue={row.stock} /></label>
                <label className="grid gap-1 text-sm text-muted-foreground">Price (USD)<input className={field} name="price" type="number" min=".01" max="999999.99" step=".01" required defaultValue={row.price} /></label>
                <button disabled={busy} aria-label={"Save " + (item?.name ?? row.product_id)} className="col-span-2 self-end rounded-lg bg-[#bc102b] px-4 py-2 text-sm font-medium text-white hover:bg-[#980b21] disabled:opacity-50 sm:col-span-1">Save</button>
              </form>
            })}
            {section === "Accounts" && accountRows.map(person => <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0"><strong className="break-all">{person.email}</strong>
                <p className="mt-1 text-sm text-muted-foreground">{person.is_admin ? "Administrator" : "Customer"} · Last sign-in {person.last_sign_in_at ? new Date(person.last_sign_in_at).toLocaleString() : "—"}</p></div>
              {!person.is_admin && <button disabled={busy} onClick={() => deleteCustomer(person)} className="rounded-lg border px-3 py-2 text-sm text-destructive hover:bg-destructive/10">Delete account</button>}
            </div>)}
            {section === "Orders" && orderRows.map(order => <details key={order.id} className="py-3">
              <summary className="cursor-pointer rounded-lg p-2 hover:bg-muted"><strong>Order {order.id.slice(0, 8)}</strong> · {usd.format(order.total)}
                <span className="mt-1 block break-words text-sm text-muted-foreground">{buyer(order)} · {new Date(order.created_at).toLocaleString()}</span></summary>
              <ul className="mt-2 grid gap-2 rounded-lg bg-muted p-4 text-sm">{order.items.map(item => <li key={item.product_id} className="flex justify-between gap-3"><span>{catalog.get(item.product_id)?.name ?? item.product_id} × {item.quantity}</span><strong>{usd.format(item.price * item.quantity)}</strong></li>)}</ul>
            </details>)}
          </div>
        </div>
      </div>
    </div>
  </section>
}
