import { createContext, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

export const camoSprintId = "3bda22bf-4339-46aa-8237-5a1e9308df57"
export type Look = { photo: string; ids: string[] }
export const defaultLooks: Look[] = [
  { photo: "/plaid-white-model.png", ids: ["stack-check-white", "result-camo"] },
  { photo: "/result-puffer-red-model.jpg", ids: ["result-puffer-red", "result-skull-cap-black"] },
  { photo: "/result-shell-lookbook.png", ids: ["result-shell-jacket", "result-shell-pants"] },
  { photo: "/shorts/stone-double-knee-model.png", ids: ["stop-copying-tee", "stone-double-knee"] },
  { photo: "/camo-sprint-model.png", ids: [camoSprintId, "track-fleece-shorts"] },
  { photo: "/runner-tee-model.png", ids: ["track-star-runner-tee", "stone-double-knee"] },
  { photo: "/plaid-black-model.png", ids: ["stack-check-black", "result-camo"] },
  { photo: "/shorts/track-fleece-model-back.png", ids: ["track-star-runner-tee", "track-fleece-shorts"] },
]


export const defaults = {
  eyebrow: "New season · Ten pieces on the rail",
  heading: "A clothing rail you can handle, right on the page.",
  caption: "Brush along the rail, slide a hanger, lift a piece to see the back.",
  topsButton: "Shop tops",
  bottoms: "Bottoms",
  bottomsCaption: "Pick a pair from the rail to see the details.",
  bottomsButton: "Shop bottoms",
  collection: "Shop the collection",
  storyTitle: "RESULT",
  story: "Everything you are today is the result of something. The risks you took, the chances you missed, the people you met, and the days nobody saw you trying. Even the things that didn't go as planned shaped who you became.\n\nRESULT is a reflection of that journey. Always evolving, never limited to one identity, one style, or one direction. Because who you are today is only part of who you're becoming.\n\nYou are the RESULT.",
  lookLabel: "Shop the look",
  topsPhoto: "", bottomsPhoto: "", storyPhoto: "", shopPhoto: "",
  autoplay: true,
  firstTop: "", firstBottom: "",
  looks: defaultLooks,
}
export type Site = typeof defaults
export type PhotoKey = "topsPhoto" | "bottomsPhoto" | "storyPhoto" | "shopPhoto"
type Snapshot = { site: Site; revision: number | null }
const initial: Snapshot = { site: defaults, revision: null }
export const Website = createContext({ ...initial, publish: async (_site: Site): Promise<void> => { throw new Error("Website provider missing.") } })

const mediaRoot = supabase?.storage.from("product-images").getPublicUrl("website/").data.publicUrl
function validPhoto(value: string) {
  return defaultLooks.some(entry => entry.photo === value) ||
    (mediaRoot && value.startsWith(mediaRoot) && /^[a-f0-9-]+\.(jpg|webp|png)$/.test(value.slice(mediaRoot.length)))
}
function readSite(raw: Partial<Site>): Site {
  const site = { ...defaults }
  for (const key of Object.keys(defaults) as (keyof Site)[]) {
    if (key === "looks" || key === "autoplay") continue
    const value = raw[key]
    // Use the new story for previously published defaults while keeping custom copy.
    if (key === "story" && value === "We choose the cut, the fabric, the finish. You choose how it all comes together.\n\nSame piece. Different RESULT.") continue
    if (key === "story" && value === "We called it RESULT because the final look comes from you. A faded tee, wide-cut cargos, a flash of yellow across the camo. Every piece has a detail you can build a fit around. Wear it loose for a late skate or button it up for a night out. Same clothes, your signature.") continue
    if (typeof value === "string" && (!key.endsWith("Photo") || validPhoto(value))) site[key] = value
  }
  site.autoplay = raw.autoplay !== false
  if (Array.isArray(raw.looks)) site.looks = raw.looks.filter(entry =>
    typeof entry?.photo === "string" && validPhoto(entry.photo) && Array.isArray(entry.ids) && entry.ids.length)
  return site
}
export function useWebsite() {
  const [snapshot, setSnapshot] = useState(initial)
  useEffect(() => {
    let mounted = true
    async function refresh() {
      const result = await supabase?.from("store_banner").select("*").eq("id", 1).single()
      const row = result?.data
      if (!mounted || !row?.website || !Number.isInteger(row.website_revision)) return
      setSnapshot(old => (old.revision ?? -1) >= row.website_revision ? old :
        { site: readSite(row.website), revision: row.website_revision })
    }
    void refresh()
    window.addEventListener("focus", refresh)
    return () => { mounted = false; window.removeEventListener("focus", refresh) }
  }, [])
  async function publish(site: Site) {
    const revision = snapshot.revision
    if (!supabase || revision === null) throw new Error("Website editor is unavailable.")
    const result = await supabase.from("store_banner").update({ website: site, website_revision: revision + 1 })
      .eq("id", 1).eq("website_revision", revision).select("website_revision").maybeSingle()
    if (result.error) throw new Error("Could not publish. Check your connection and admin access.")
    if (!result.data) throw new Error("A newer version exists. Reload the website before editing again.")
    setSnapshot({ site, revision: revision + 1 })
  }
  return { ...snapshot, publish }
}
