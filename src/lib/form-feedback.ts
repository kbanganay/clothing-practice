function bar(field: Element) {
  return field.closest(".auth-field, .phone-field, [data-input-bar]") ?? field
}

export function shake(element: Element | null) {
  if (!element) return
  element.getAnimations().filter(a => a.id === "field-shake").forEach(a => a.cancel())
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  element.animate([0,-5,4,-3,2,0].map(x => ({ translate: x + "px" })),
    { id: "field-shake", duration: 310, easing: "ease-out" })
}

export function invalidField(field: Element | null) {
  if (!field) return
  const target = bar(field)
  target.setAttribute("data-field-error", "")
  field.setAttribute("aria-invalid", "true")
  shake(target)
}

export function clearField(field: Element) {
  const target = bar(field)
  if (!target.hasAttribute("data-field-error")) return
  target.removeAttribute("data-field-error")
  field.removeAttribute("aria-invalid")
  target.getAnimations().filter(a => a.id === "field-shake").forEach(a => a.cancel())
}

export function validateInventory(form: HTMLFormElement) {
  const price = form.querySelector<HTMLInputElement>('[name="price"]')
  const sale = form.querySelector<HTMLInputElement>('[name="sale"]')
  const file = form.querySelector<HTMLInputElement>('input[name="photo"],input[name="chart"]')
  const image = file?.files?.[0]
  if (sale && price && sale.valueAsNumber >= price.valueAsNumber) {
    sale.setCustomValidity("Sale price must be lower than the original price.")
    sale.reportValidity()
    sale.setCustomValidity("")
    return false
  }
  if (file && image && (!image.size || image.size > 5242880 || !["image/jpeg","image/png","image/webp"].includes(image.type))) {
    file.setCustomValidity("Choose a PNG, JPG or WebP up to 5 MB.")
    file.reportValidity()
    file.setCustomValidity("")
    return false
  }
  return true
}
