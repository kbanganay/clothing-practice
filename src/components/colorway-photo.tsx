import { useState } from "react"

export default function ColorwayPhoto({src, alt, className}: {src: string; alt: string; className: string}) {
  const [base, setBase] = useState(src)
  // Keep a running wipe mounted. If the selection changes mid-wipe, the
  // latest requested photo becomes the next layer once this one settles.
  const [painting, setPainting] = useState<string | null>(null)
  const incoming = painting ?? src
  return <>
    <img src={base} alt={alt} draggable={false}
      className={painting ? className + " colorway-outgoing" : className} />
    {incoming !== base && <img key={incoming} src={incoming} alt="" aria-hidden="true" draggable={false}
      className={className + " colorway-paint"} data-ready={painting === incoming}
      onLoad={() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setBase(incoming)
        else setPainting(incoming)
      }}
      onAnimationEnd={() => { setBase(incoming); setPainting(null) }} />}
  </>
}
