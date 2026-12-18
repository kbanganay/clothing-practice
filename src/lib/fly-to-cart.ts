export function flyToCart(button: HTMLButtonElement, image?: string) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const dialog = button.closest("dialog")
  const cart = dialog?.querySelector(".look-cart") ?? document.querySelector('.account-links a[href="#cart"]')
  if (!cart) return
  const from = button.getBoundingClientRect()
  const to = cart.getBoundingClientRect()
  const x = from.left + from.width / 2
  const y = from.top + from.height / 2
  const dx = to.left + to.width / 2 - x
  const dy = to.top + to.height / 2 - y
  const lift = Math.min(125, Math.max(0, (y - 30) * .24))
  const bend = x > innerWidth / 2 ? -60 : 60
  const tile = document.createElement("img")
  tile.alt = ""
  tile.src = image || "/result-brand/track-star-tab.svg"
  tile.className = "cart-flight"
  tile.style.left = x - 27 + "px"
  tile.style.top = y - 27 + "px"
  // Keep the thumbnail in the same browser layer as the open lookbook.
  const layer = dialog ?? document.body
  layer.append(tile)
  const frames = Array.from({ length: 31 }, (_, index) => {
    const t = index / 30
    const arc = 4 * t * (1 - t)
    const left = dx * t + bend * arc
    const top = Math.max(26 - y, dy * t - lift * arc)
    const scale = .68 + .35 * arc - .47 * t
    return { transform: `translate3d(${left}px,${top}px,0) scale(${scale})`, opacity: Math.min(1, t * 9, (1-t)*8) }
  })
  const flight = tile.animate(frames, { duration: 660, easing: "cubic-bezier(.33,0,.28,1)" })
  flight.oncancel = () => tile.remove()
  flight.onfinish = () => {
    tile.remove()
    cart.animate([{scale:1}, {scale:1.22}, {scale:1}], {duration:260, easing:"ease-out"})
  }
}
