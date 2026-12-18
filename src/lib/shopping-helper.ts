import type { Size, SizeStock } from "./sizes"

export type ShopperItem = {
  id: string; name: string; category: string; price?: number; image?: string; sizeStock?: SizeStock
}

const sizeNames: Record<string, Size> = {
  s: "S", small: "S", m: "M", medium: "M", l: "L", large: "L", xl: "XL", "extra large": "XL",
}

export function findForShopper(question: string, products: ShopperItem[], previousIds: string[] = [], previousQuestion = "") {
  const text = question.toLowerCase().replaceAll(",", "").replaceAll("-", " ")
  const sizeWord = text.match(/\b(extra large|xl|small|medium|large|s|m|l)\b/)?.[1]
  const size = sizeWord ? sizeNames[sizeWord] : undefined
  const budget = text.match(/\b(under|below|less than|below sa|budget(?: of)?|up to|at most|max(?:imum)?|hanggang|wala pang)\s*(?:₱|php|p)?\s*(\d+(?:\.\d{1,2})?)/)
  const strict = budget && ["under","below","less than","wala pang"].includes(budget[1])
  const style = /\b(style|pair|pairs|match with|goes with|bagay|terno)\b/.test(text)
  const shorts = /\b(shorts?|cargo|denim|mesh)\b/.test(text)
  const tops = /\b(tops?|shirts?|tees?|hoodies?|polo|henley|sweatshirt|cardigan|oxford)\b/.test(text)
  const category = style && shorts ? "Tops" : style && tops ? "Shorts" : shorts ? "Shorts" : tops ? "Tops" : undefined
  const keywords = style ? [] : text.match(/\b(camo|cargo|denim|mesh|hoodie|polo|henley|sweatshirt|cardigan|oxford|breton|thorn|chevron|star)\b/g) ?? []
  const filipino = /\b(may|ba|na|po|magkano|paano|kung|naman|salamat|meron)\b/i
  const followUp = !category && !keywords.length && previousIds.length > 0 &&
    (size || budget || /\b(magkano|price|much|sizes?|stock|available)\b/.test(text))
  const taglish = filipino.test(question) || (followUp && text.trim().split(/\s+/).length < 3 && filipino.test(previousQuestion))
  const candidates = products.filter(p => (!followUp || previousIds.includes(p.id)) &&
    (!category || p.category === category) && keywords.every(word => p.name.toLowerCase().includes(word)) &&
    (!budget || (p.price != null && (strict ? p.price < Number(budget[2]) : p.price <= Number(budget[2])))))
  if (/\b(xxl|xxs|xs|2xl)\b/.test(text)) return { reply: "Our size range is S, M, L, and XL. Try one of those sizes.", items: [] }
  if (candidates.length === 1 && (keywords.length || category || followUp) && !style) {
    const p = candidates[0]
    const available = Object.entries(p.sizeStock ?? {}).filter(([,qty]) => qty > 0).map(([label]) => label)
    const intro = (taglish ? "Meron tayong " : "We carry the ") + p.name + (p.price == null ? "." : " (₱" + p.price + ").")
    let detail = taglish ? "Hindi pa confirmed ang stock nito." : "I can't confirm its stock yet."
    if (p.sizeStock) {
      if (!available.length) detail = taglish ? "Sold out ito ngayon. Gusto mong tumingin ng ibang design?" : "It's sold out right now. Want to look at other designs?"
      else if (size && available.includes(size)) detail = taglish ? "May stock sa size " + size + "." : "Size " + size + " is available."
      else detail = (size ? (taglish ? "Ubos ang size " : "Sold out in ") + size + ". " : "") +
        (taglish ? "May stock sa " : "Available sizes: ") + available.join(", ") + "."
    }
    return {reply:intro + " " + detail, items:[p]}
  }
  if (!(followUp || keywords.length || category || size || budget || /\b(available|stock|meron)\b/.test(text)))
    return { reply: "Try a product type, size, or budget, like “May shorts na M under ₱950?”", items: [] }
  if (!products.some(p => p.sizeStock && p.price != null))
    return { reply: "I can’t confirm inventory right now. Message the store for help.", items: [] }
  const items = candidates.filter(p => p.price != null && p.sizeStock &&
    (size ? p.sizeStock[size] > 0 : Object.values(p.sizeStock).some(n => n > 0)) &&
    (!category || p.category === category) && keywords.every(word => p.name.toLowerCase().includes(word)) &&
    (!budget || (strict ? p.price < Number(budget[2]) : p.price <= Number(budget[2]))))
    .sort((a,b) => a.price! - b.price!)
  const reply = !items.length ? (taglish ? "Walang available na pasok sa hanap mo ngayon. Gusto mong sumubok ng ibang size o design?" : "No confirmed matches. Want to try another size or design?") :
    taglish ? `May ${items.length} na pasok sa hanap mo${size ? " sa size " + size : ""}. Tingnan mo rito.` :
    style ? "Try pairing it with one of these in-stock pieces." :
    `Found ${items.length} in-stock ${items.length === 1 ? "item" : "items"}${size ? " in size " + size : ""}.`
  return { reply, items }
}
