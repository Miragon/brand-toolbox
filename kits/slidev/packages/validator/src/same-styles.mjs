/**
 * Both windows must render the same stylesheets, or `window-size-independent`
 * reports the difference between two states of the CSS as one between two window
 * sizes. UnoCSS generates its sheet while Vite compiles the slides and pushes each
 * new state to the windows connected at that moment. A window that fetched the
 * sheet before its connection was up misses the rest and keeps the old sheet, so
 * on a slow runner its icons and utility classes stay unstyled for the whole run.
 */

const MAX_RELOADS = 3

/** The text of every stylesheet Vite injected into the page, in a comparable form; null when Vite reloads the page meanwhile. */
function viteStyles(page) {
  return page
    .evaluate(() =>
      JSON.stringify(
        [...document.querySelectorAll('style[data-vite-dev-id]')]
          .map((style) => [style.dataset.viteDevId, style.textContent])
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
      ),
    )
    .catch(() => null)
}

/** Reload both pages with `reload` until they hold the same stylesheets. Resolves false when they never do. */
export async function ensureSameStyles(page, otherPage, reload) {
  for (let reloads = 0; ; reloads++) {
    const [styles, otherStyles] = await Promise.all([viteStyles(page), viteStyles(otherPage)])
    if (styles !== null && styles === otherStyles) return true
    if (reloads === MAX_RELOADS) return false
    await Promise.all([reload(page), reload(otherPage)])
  }
}
