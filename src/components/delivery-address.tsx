import { invalidField, shake } from "@/lib/form-feedback"
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import "flag-icons/css/flag-icons.min.css"
import { Check, MapPin, ChevronDown, Phone, Pencil, Trash2 } from "lucide-react"
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min"

const names = new Intl.DisplayNames(["en"], {type:"region"})
const countries = getCountries().sort((a,b)=>(names.of(a) ?? a).localeCompare(names.of(b) ?? b))

const fields = [
  ["first_name","First name","given-name"],["last_name","Last name","family-name"],
  ["street","Street address","street-address"],["barangay","Barangay","off"],
  ["postal_code","Postal code","postal-code"],["city","City / municipality","address-level2"],
  ["region","Region","address-level1"],["phone","Phone","tel"],
] as const
export type Address = Record<typeof fields[number][0] | "country", string>

function PhoneField({value}:{value?:string}) {
  const parsed = value ? parsePhoneNumberFromString(value,"PH") : undefined
  const [country,setCountry] = useState<CountryCode>(parsed?.country ?? "PH")
  return <div className="phone-field flex min-w-0 items-center gap-3 rounded-lg border bg-background px-3 py-2 focus-within:border-[#ffdf00] sm:col-span-2">
    <Phone size={16} aria-hidden="true" className="shrink-0 text-neutral-400"/>
    <label className="min-w-0 flex-1"><span className="block text-xs text-neutral-400">Phone</span>
      <span className="flex items-center gap-1.5"><span>+{getCountryCallingCode(country)}</span>
        <input type="tel" name="phone" autoComplete="tel-national" aria-label="Phone number" required maxLength={24} defaultValue={parsed?.nationalNumber ?? value} className="min-w-0 flex-1 bg-transparent"/>
      </span>
    </label>
    <div className="relative flex min-h-11 items-center gap-2 border-l pl-3">
      <span aria-hidden="true" className={"fi fi-"+country.toLowerCase()+" text-xl"}/><ChevronDown aria-hidden="true" size={15}/>
      <select aria-label="Phone country code" name="dialCountry" value={country} onChange={e=>setCountry(e.target.value as CountryCode)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        {countries.map(c=><option key={c} value={c}>{names.of(c)} (+{getCountryCallingCode(c)})</option>)}
      </select>
    </div>
  </div>
}
export default function DeliveryAddress({userId,children,locked=false}:{userId:string; children?:React.ReactNode; locked?:boolean}) {
  const [saved,setSaved] = useState<Address|null>(null)
  const [editing,setEditing] = useState(false)
  const [loading,setLoading] = useState(true)
  const [saving,setSaving] = useState(false)
  const [error,setError] = useState("")
  const [retry,setRetry] = useState(0)
  const [confirmDelete,setConfirmDelete] = useState(false)
  async function remove() {
    setSaving(true); setError("")
    try {
      const {error} = await supabase!.from("customer_addresses").delete().eq("user_id",userId)
      if(error) throw error
      setSaved(null); setEditing(false); setConfirmDelete(false)
    } catch { setError("Could not delete your address. Try again.") }
    finally {setSaving(false)}
  }
  useEffect(()=>{
    let alive=true
    setLoading(true); setError("")
    void supabase!.from("customer_addresses").select("*").eq("user_id",userId).maybeSingle().then(result=>{
      if (!alive) return
      setLoading(false)
      if(result.error){setError(result.error.message);return}
      setSaved(result.data); setEditing(!result.data)
    })
    return ()=>{alive=false}
  },[userId,retry])
  async function save(form:HTMLFormElement) {
    const data=new FormData(form)
    const address=Object.fromEntries(fields.map(([key])=>[key,String(data.get(key)).trim()])) as Address
    address.country="Philippines"
    const phone = parsePhoneNumberFromString(address.phone, String(data.get("dialCountry")) as CountryCode)
    if(!phone?.isPossible()){invalidField(form.querySelector('[name="phone"]'));setError("Enter a valid phone number for the selected country.");return}
    address.phone=phone.number
    setSaving(true); setError("")
    try {
      const result=await supabase!.from("customer_addresses").upsert({...address,user_id:userId})
      if(result.error) throw result.error
      setSaved(address); setEditing(false)
    } catch {shake(form.querySelector("button:not([type=button])"));setError("Could not save your address. Check your entries and try again.")}
    finally {setSaving(false)}
  }
  return <section className="grid min-w-0 max-w-2xl gap-4 rounded-2xl border bg-card p-4 sm:p-6">
    <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><MapPin size={20} aria-hidden/>Delivery address</h2>
    {error && <p role="alert">{error} {!editing && <button onClick={()=>setRetry(n=>n+1)}>Retry</button>}</p>}
    {loading ? <p>Loading address…</p> : editing ? <form className="address-editor address-transition grid min-w-0 gap-5" onSubmit={e=>{e.preventDefault();void save(e.currentTarget)}}>
      {(["Recipient", "Shipping address"] as const).map(group => (
        <div key={group} role="group" aria-label={group} className="grid min-w-0 gap-3 sm:grid-cols-2">
          <h3 className="address-group flex items-center justify-between border-t pt-4 text-xs font-semibold uppercase tracking-widest sm:col-span-2">
            {group}
            {group === "Shipping address" && <span className="flex items-center gap-2 text-sm font-normal normal-case tracking-normal text-current"><span aria-hidden className="fi fi-ph"/>Philippines</span>}
          </h3>
          {fields.filter(([key]) => (key.endsWith("_name") || key === "phone") === (group === "Recipient")).map(([key,label,auto])=>key==="phone" ? <PhoneField key={key} value={saved?.phone}/> : <label key={key} className={"grid min-w-0 gap-1.5 text-sm "+(["street","barangay","region"].includes(key)?"sm:col-span-2":"")}>{label}
      <input required aria-label={label} autoComplete={auto} type="text" inputMode={key==="postal_code"?"numeric":undefined} pattern={key==="postal_code"?"[0-9]{4}":undefined} defaultValue={saved?.[key]} name={key} maxLength={key==="street"?250:key==="postal_code"?4:key.endsWith("_name")?100:120} className="min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-base sm:text-sm"/></label>)}
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
        <button type="button" disabled={saving} className="min-h-11 rounded-lg border px-4 text-sm font-medium" onClick={()=>{setEditing(false);setError("")}}>Cancel</button>
        <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-yellow-300 px-4 text-sm font-semibold text-black"><Check size={16} aria-hidden/>{saving?"Saving...":"Save address"}</button>
      </div>
    </form> : saved ? <div className="address-transition address-return grid gap-4">
      <address className="not-italic leading-relaxed"><strong>{saved.first_name} {saved.last_name}</strong><br/>{saved.street}, {saved.barangay}<br/>{saved.postal_code} {saved.city}, {saved.region}<br/>{saved.country} · {saved.phone}</address>
      {confirmDelete && !children ? (
        <div className="address-transition grid gap-4 border-t border-white/10 pt-4" role="group" aria-label="Confirm address removal">
          <div className="flex items-start gap-3">
            <span className="rounded-full bg-red-400/10 p-2 text-red-300"><Trash2 size={18} aria-hidden /></span>
            <div><h3 className="font-semibold">Delete saved address?</h3>
              <p className="mt-1 text-sm text-neutral-400">You’ll need to enter an address at your next checkout.</p>
            </div>
          </div>
          <div className="address-actions">
            <button type="button" autoFocus disabled={saving} onClick={()=>setConfirmDelete(false)}>Keep address</button>
            <button type="button" data-action="danger" disabled={saving || locked} onClick={()=>void remove()}>{saving ? "Deleting?" : "Delete"}</button>
          </div>
        </div>
      ) : <div className="address-actions">
        <button type="button" disabled={locked || saving} onClick={()=>setEditing(true)}><Pencil size={15} aria-hidden />Edit address</button>
        {!children && <button type="button" data-action="danger" disabled={locked || saving} onClick={()=>setConfirmDelete(true)}><Trash2 size={15} aria-hidden />Delete</button>}
      </div>}
      {children && <><fieldset className="rounded-lg border p-3"><legend className="px-1 text-sm">Payment method</legend><label className="flex items-center gap-3"><input type="radio" checked readOnly name="payment" /><span aria-hidden="true">💵</span> Cash on delivery</label></fieldset><div>{children}</div></>}
    </div> : !error && <button className="address-transition address-return justify-self-start rounded border px-3 py-2" onClick={()=>setEditing(true)}>Add address</button>}
  </section>
}
