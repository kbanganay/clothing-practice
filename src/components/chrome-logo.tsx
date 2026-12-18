import { useEffect, useRef } from "react"

export default function ChromeLogo() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const turn = useRef(0)
  const tilt = useRef(-6)
  useEffect(() => {
    const node = canvas.current!
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0, last = 0, visible = false, disposed = false
    let chrome: ReturnType<typeof import("./chrome-renderer").createChrome> | undefined
    function draw(time: number) {
      const speed = .072 + .1 * Math.sin(turn.current * Math.PI / 180) ** 2
      if (last && !drag.current && !motion.matches) turn.current += Math.min(time-last,50)*speed
      last = time
      if (chrome) chrome.render(turn.current, tilt.current)
      else node.style.transform = `rotateX(${tilt.current}deg) rotateY(${turn.current}deg)`
      frame = requestAnimationFrame(draw)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      last = 0
      if (visible) frame = requestAnimationFrame(draw)
    })
    observer.observe(node.parentElement!)
    Promise.all([
      import("./chrome-renderer"),
      fetch("/result-brand/track-star-chest.svg").then(response => response.text()),
    ]).then(([module, svg]) => {
      if (disposed || !node.getContext("webgl2", {alpha:true, antialias:true})) return
      chrome = module.createChrome(node, svg)
      node.style.transform = ""
      chrome.render(turn.current, tilt.current)
      node.style.backgroundImage = "none"
    }).catch(() => { /* Keep the rotating SVG on devices without WebGL. */ })
    return () => {
      disposed = true
      observer.disconnect()
      cancelAnimationFrame(frame)
      chrome?.dispose()
    }
  }, [])
  return <button type="button" className="chrome-logo" aria-label="Rotate RESULT logo"
    onKeyDown={e => {
      if (!e.key.startsWith("Arrow")) return
      e.preventDefault()
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") turn.current += e.key === "ArrowLeft" ? -30 : 30
      else tilt.current = Math.max(-35,Math.min(35,tilt.current + (e.key === "ArrowUp" ? 5 : -5)))
    }}
    onPointerDown={e => {
      if (!e.isPrimary) return
      drag.current = {x:e.clientX,y:e.clientY}
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e => {
      if (!drag.current || !e.isPrimary) return
      turn.current += (e.clientX-drag.current.x)*1.6
      tilt.current = Math.max(-35,Math.min(35,tilt.current+drag.current.y-e.clientY))
      drag.current = {x:e.clientX,y:e.clientY}
    }}
    onLostPointerCapture={() => { drag.current = null }}>
    <canvas ref={canvas} className="pointer-events-none size-full min-h-0 min-w-0" aria-hidden="true" />
  </button>
}
