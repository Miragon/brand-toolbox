/**
 * Browser-side: the slide's layout in slide space, one entry per element in DOM
 * order: [name, x, y, width, height, font-size], relative to the slide. Self-contained, because
 * Playwright serialises it into the page.
 */
export function measureLayout(n) {
  // The slide itself: the canvas around it also holds every other slide Slidev has
  // mounted so far, which differs between the two windows by timing alone.
  const root = document.querySelector(`.slidev-page-${n}:not(.disable-view-transition)`)
  if (!root) return null
  const box = root.getBoundingClientRect()
  const scale = box.width / (root.offsetWidth || 980)
  const round = (v) => Math.round(v * 10) / 10
  const nameOf = (el) => {
    const firstClass = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : ''
    const tag = el.tagName.toLowerCase()
    if (firstClass) return `${tag}.${firstClass}`
    const text = el.children.length === 0 ? (el.textContent ?? '').trim().slice(0, 30) : ''
    return text ? `${tag} "${text}"` : tag
  }
  return [...root.querySelectorAll('*')].map((el) => {
    const r = el.getBoundingClientRect()
    // A hidden element sits at the window's origin, which moves with the letterbox: no position.
    if (!r.width && !r.height) return [nameOf(el), 0, 0, 0, 0, getComputedStyle(el).fontSize]
    return [nameOf(el), round((r.left - box.left) / scale), round((r.top - box.top) / scale), round(r.width / scale), round(r.height / scale), getComputedStyle(el).fontSize]
  })
}
