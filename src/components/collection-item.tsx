import { teeColors } from "./tee-color-tags"
import Price from "./price"
import StockLabel from "./stock-label"
import { useEffect, useRef, useState } from "react"
import type { RailGarment } from "./ui/product-rail-gallery"

type Variant = RailGarment & { confirmedStock: number | null }

export default function CollectionItem({ product: primary, square, accessory }: {
  product: Variant & { alternateColor?: Variant }
  square: boolean
  accessory: boolean
}) {
  const [selected, setSelected] = useState(primary.id)
  const alternate = primary.alternateColor
  const colors = alternate && teeColors(primary.id)
  const product = alternate?.id === selected ? alternate : primary
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = card.current
    if (!node || !("IntersectionObserver" in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      node.classList.toggle("card-offscreen", !entry.isIntersecting)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const [angle, setAngle] = useState(0)
  const [backFailed, setBackFailed] = useState(false)
  const gesture = useRef<{ x: number; angle: number } | null>(null)
  const dragged = useRef(false)
  const back = product.backImage && !backFailed && Math.cos(angle * Math.PI / 180) < 0

  return <div ref={card} className="shop-card grid content-start p-4">
    <a href={"#product/" + product.id} className="grid content-start gap-2"
    aria-label={product.name}
    title="Drag or use the arrow keys to rotate. Open for details."
    onClick={event => {
      if (dragged.current && event.detail !== 0) event.preventDefault()
      dragged.current = false
    }}
    onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault()
        setAngle(value => value + (event.key === "ArrowLeft" ? -30 : 30))
      }
    }}>
    <span className={"block touch-pan-y cursor-grab select-none active:cursor-grabbing " + (accessory ? "mx-auto aspect-square w-2/3 max-w-56" : square ? "aspect-square w-full" : "h-72 sm:h-80 lg:h-96")}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        dragged.current = false
        gesture.current = { x: event.clientX, angle }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        if (!event.isPrimary || !gesture.current) return
        const distance = event.clientX - gesture.current.x
        if (Math.abs(distance) > 5) dragged.current = true
        if (dragged.current) setAngle(gesture.current.angle + distance * 1.2)
      }}
      onLostPointerCapture={() => { gesture.current = null }}
      onPointerCancel={() => { dragged.current = false }}>
      <img src={back ? product.backImage : product.image} alt="" draggable={false}
        onError={() => { if (back) setBackFailed(true) }}
        style={{ transform: "perspective(900px) rotateY(" + (angle + (back ? 180 : 0)) + "deg)" }}
        className="pointer-events-none h-full w-full object-contain" />
    </span>
    <h3 className="product-name font-semibold">{colors ? primary.name.split(" \u00b7 ")[0] : product.name}</h3>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p><Price current={product.tag} original={product.originalTag} /></p>
      <StockLabel quantity={product.confirmedStock} />
    </div>
    </a>
    {colors && <div role="group" aria-label="Choose color" className="mt-1 flex">
      {colors.map(({id, label}) => <button key={id} type="button"
        aria-label={label} title={label} aria-pressed={product.id === id}
        className="group grid size-8 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
        onClick={() => {
          setSelected(id)
          setBackFailed(false)
          dragged.current = false
        }}>
        <span className="size-3.5 rounded-full border border-white/50 shadow-sm transition-shadow group-aria-pressed:ring-1 group-aria-pressed:ring-white group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-black"
          style={{backgroundColor: label === "White" ? "#fafafa" : label === "Red" ? "#b72530" : "#101010"}} />
      </button>)}
    </div>}
  </div>
}
