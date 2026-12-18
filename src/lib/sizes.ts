export const sizes = ["S", "M", "L", "XL"] as const
export type Size = typeof sizes[number]
export type SizeStock = Record<Size, number>
export function splitVariant(key: string) {
  const [product, size] = key.split("|")
  return { product, size: sizes.find(value => value === size) }
}

export function isOneSize(id: string) {
  return ["result-skull-cap-black", "result-skull-cap-white"].includes(id)
}
export function sizeLabel(id: string, size?: string | null) {
  return isOneSize(id) ? "One size" : size
}
