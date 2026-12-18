import { useEffect, useRef, useState, type ReactNode } from "react"
import { ZoomIn, ZoomOut } from "lucide-react"

const initial = { scale: 1, x: 0, y: 0 }
const maxScale = 4

function constrain(offset: number, scale: number) {
  const edge = (scale - 1) * 50
  return Math.max(-edge, Math.min(edge, offset))
}

export default function ProductZoom({ children }: { children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null)
  const [view, setView] = useState(initial)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const zoomed = view.scale > 1

  useEffect(() => {
    const node = viewport.current
    if (!node) return

    function onWheel(event: WheelEvent) {
      if (!event.deltaY || event.ctrlKey || event.metaKey || drag) return
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1
      const delta = event.deltaY * unit
      if ((delta > 0 && !zoomed) || (delta < 0 && view.scale === maxScale)) return
      event.preventDefault()
      // Measure the pointer from the center in percentages of the viewport.
      const px = (event.clientX - rect.left) * 100 / rect.width - 50
      const py = (event.clientY - rect.top) * 100 / rect.height - 50
      setView(previous => {
        const scale = Math.max(1, Math.min(maxScale, previous.scale * Math.exp(-delta * .0025)))
        const ratio = scale / previous.scale
        return {
          scale,
          x: constrain(px + (previous.x - px) * ratio, scale),
          y: constrain(py + (previous.y - py) * ratio, scale),
        }
      })
    }

    node.addEventListener("wheel", onWheel, { passive: false })
    return () => node.removeEventListener("wheel", onWheel)
  }, [drag, view.scale, zoomed])

  return <div className="relative size-full">
    <div ref={viewport} className="size-full overflow-clip">
      <div className={"relative size-full " + (drag ? "" : "motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out")}
        style={{ transform: `translate(${view.x}%, ${view.y}%) scale(${view.scale})` }}>
        {children}
      </div>
      {zoomed && <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={event => {
          if (!event.isPrimary) return
          const node = event.currentTarget
          node.setPointerCapture(event.pointerId)
          setDrag({
            x: event.clientX - view.x * node.clientWidth / 100,
            y: event.clientY - view.y * node.clientHeight / 100,
          })
        }}
        onPointerMove={event => {
          if (!drag || !event.isPrimary) return
          const node = event.currentTarget
          setView({
            scale: view.scale,
            x: constrain((event.clientX - drag.x) * 100 / node.clientWidth, view.scale),
            y: constrain((event.clientY - drag.y) * 100 / node.clientHeight, view.scale),
          })
        }}
        onLostPointerCapture={() => setDrag(null)} />}
    </div>
    <button type="button" aria-label={zoomed ? "Zoom out" : "Zoom in"}
      className="absolute bottom-2 right-2 z-10 grid size-11 place-items-center rounded-full border border-white/30 bg-black/80 text-white hover:text-yellow-300"
      onClick={() => setView(zoomed ? initial : { ...initial, scale: 2 })}>
      {zoomed ? <ZoomOut size={21} /> : <ZoomIn size={21} />}
    </button>
  </div>
}
