export default function StockLabel({ quantity, showCount = false }: { quantity: number | null; showCount?: boolean }) {
  if (quantity === null) return <span className="text-stone-300">Stock unconfirmed</span>
  if (quantity === 0) return <span className="text-red-400">Out of stock</span>
  if (quantity < 5) return <span className="font-medium text-orange-400">Low stock{showCount && " · " + quantity + " left"}</span>
  return showCount ? <span>{quantity} in stock</span> : null
}
