import { shake } from "@/lib/form-feedback"
import { createContext, useContext, useState } from "react"

import { Camera } from "lucide-react"

export type PhotoSlot = "Front" | "Back" | "Side" | "On model" | "On model (back)"
export const photoSlots: PhotoSlot[] = ["Front","Back","Side","On model","On model (back)"]
export const PhotoEditor = createContext<((id:string, slot:PhotoSlot, file:File)=>Promise<void>) | null>(null)

export function ReplacePhoto({id,slot,compact=false}:{id:string;slot:PhotoSlot;compact?:boolean}) {
  const save = useContext(PhotoEditor)
  const [status,setStatus] = useState("")
  const [busy,setBusy] = useState(false)
  if (!save) return null
  return <div className="grid justify-items-start gap-1 text-sm"><label title={"Change "+slot.toLowerCase()+" photo"} className={"relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-white/25 bg-neutral-950/90 font-semibold text-white shadow-md hover:border-yellow-400 focus-within:outline focus-within:outline-yellow-400 "+(compact?"size-8":"min-h-10 px-4")}>
    <Camera size={16} aria-hidden="true" className="text-yellow-300"/>
    {!compact && (busy ? "Uploading…" : "Change photo")}
    <input aria-label={"Choose "+slot+" photo"} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} className="absolute inset-0 w-full cursor-pointer opacity-0" onChange={async e=>{
      const file=e.target.files?.[0]
      e.target.value=""
      if(!file) return
      setBusy(true); setStatus("")
      try {await save(id,slot,file);setStatus("Photo saved.")}
      catch(error){shake(e.target.closest("label"));setStatus(error instanceof Error ? error.message : "Upload failed. Try again.")}
      finally {setBusy(false)}
    }}/>
  </label><span role="status" className={status?"w-max max-w-48 rounded bg-neutral-950 px-2 py-1 text-xs text-white":"hidden"}>{status}</span></div>
}
