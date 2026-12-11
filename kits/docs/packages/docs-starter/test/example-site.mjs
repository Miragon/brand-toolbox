import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PACKAGE_DIR } from './support.mjs'

export function assertExampleSite(dist) {
  const page = (path) => readFileSync(join(dist, path), 'utf8')

  const start = page('guide/getting-started.html')
  for (const id of ['changes-from-06', 'über-uns', 'c--c', 'step-1-install-the-miragondocs-helper', 'setup', 'setup-1']) {
    assert.match(start, new RegExp(`<h[23] id="${id}"`), id)
  }
  assert.match(start, /href="#changes-from-06"/)

  assert.match(start, /<svg class="miragon-komet"/)
  assert.doesNotMatch(start, /miragon-legal-wortmarke/)

  assert.match(start, /<a class="miragon-github" href="https:\/\/github\.com\/Miragon\/beispiel" target="_blank" rel="noopener noreferrer" aria-label="GitHub">/)
  assert.doesNotMatch(start, /miragon-github-stars/)
  assert.match(start, /<aside class="miragon-star-prompt">[\s\S]*?Did this page help\?[\s\S]*?<\/aside>/)
  assert.match(start, /<a class="miragon-star-prompt-sponsor" href="https:\/\/github\.com\/sponsors\/Miragon" target="_blank" rel="noopener noreferrer">[\s\S]*?Sponsor[\s\S]*?<\/a>/)
  assert.doesNotMatch(page('index.html'), /miragon-star-prompt/)

  for (const [path, className] of [['index.html', 'miragon-legal'], ['guide/getting-started.html', 'miragon-legal has-sidebar']]) {
    const html = page(path)
    assert.match(html, new RegExp(`<footer class="${className}"`), path)
    const row = html.match(/<footer class="miragon-legal[\s\S]*?<\/footer>/)?.[0] ?? ''
    const links = [...row.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map(([, attributes, text]) => ({ attributes, text }))
    assert.deepEqual(links.map((l) => l.text.replace(/\d{4}/, 'YYYY')), ['© YYYY Miragon GmbH', 'Impressum', 'Datenschutz'], path)
    assert.deepEqual(
      links.map((l) => l.attributes),
      ['https://www.miragon.io/', 'https://www.miragon.io/impressum/', 'https://www.miragon.io/datenschutz/'].map(
        (href) => `href="${href}" target="_blank" rel="noopener noreferrer"`,
      ),
      path,
    )
  }
  assert.match(page('404.html'), /https:\/\/www\.miragon\.io\/impressum\//)
  assert.match(page('404.html'), /\\?"copyrightLink\\?":\\?"https:\/\/www\.miragon\.io\/\\?"/)

  const booking = page('guide/booking.html')
  assert.deepEqual([...booking.matchAll(/<span class="miragon-cal-key"[^>]*>([^<]*)</g)].map(([, key]) => key), ['With whom?', 'Duration', 'Time'])
  assert.deepEqual([...booking.matchAll(/<span class="miragon-cal-name"[^>]*>([^<]*)</g)].map(([, name]) => name), ['Ada Example', 'Grace Example'])
  assert.deepEqual([...booking.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*class="miragon-cal-duration"[^>]*>\s*([^<]*?)\s*</g)].map(([, pressed, label]) => `${label}:${pressed}`), ['15 min:true', '30 min:false'])
  assert.match(booking, /<a href="https:\/\/cal\.miragon\.io\/ada-example\/15min" target="_blank" rel="noopener noreferrer"[^>]*>Open in a new tab<\/a>/)
  assert.doesNotMatch(booking, /<iframe/, 'the iframe only exists in the browser')
  assert.doesNotMatch(start, /miragon-cal/, 'only the page that imports it shows the booking pages')

  const index = page('index.html')
  assert.match(index, /<link rel="icon" type="image\/svg\+xml" href="\/beispiel\/logo\/miragon-komet-blau\.svg">/)
  assert.match(index, /<meta name="theme-color" content="#335DE5" media="\(prefers-color-scheme: light\)">/)
  assert.match(index, /<meta name="theme-color" content="#1D1D1D" media="\(prefers-color-scheme: dark\)">/)
  assert.match(index, /<link rel="preload" href="\/beispiel\/assets\/geist-latin-wght-normal\.[\w-]+\.woff2" as="font"/)
  assert.ok(existsSync(join(dist, 'logo/miragon-komet-blau.svg')), 'favicon in the built site')
  assert.deepEqual(
    readFileSync(join(dist, 'logo/miragon-komet-blau.svg')),
    readFileSync(join(PACKAGE_DIR, 'assets/logo/miragon-komet-blau.svg')),
    'favicon is the unaltered official file',
  )

  assertSeo(dist, page)

  assert.equal(page('guide/diagrams.html').match(/<div class="mermaid"><\/div>/g)?.length, 9)
  const chunk = readdirSync(join(dist, 'assets')).find((f) => /^guide_diagrams\.md\.[\w-]+\.js$/.test(f))
  assert.match(page(`assets/${chunk}`), /flowchart%20LR/)
  const css = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.css')).map((f) => page(`assets/${f}`)).join('')
  assert.match(page('guide/diagrams.html'), /<div data-zoom>/)
  for (const pattern of ['.miragon-legal', '--cd-ui-seite', 'Geist Variable', '.mermaid svg', '.miragon-komet', '.miragon-zoom']) assert.ok(css.includes(pattern), pattern)
  assert.ok(!css.includes('inter-roman'), 'no Inter from VitePress')
  assert.ok(readdirSync(join(dist, 'assets')).some((f) => /^geist-mono-latin-wght-normal\.[\w-]+\.woff2$/.test(f)), 'Geist Mono')
  const js = readdirSync(join(dist, 'assets'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => page(`assets/${f}`)).join('')
  for (const pattern of ['--cd-ui-text-leise', '--cd-ui-kontur', 'graticuleColor']) assert.ok(js.includes(pattern), pattern)
}

// The example builds with DOCS_BASE=/beispiel/ and siteUrl https://miragon.github.io.
function assertSeo(dist, page) {
  const home = 'https://miragon.github.io/beispiel/'
  const head = (path) => page(path).match(/<head>[\s\S]*?<\/head>/)[0]

  const subpage = head('guide/getting-started.html')
  const ownDescription = "Install the Miragon docs kit and see what a tool's docs page looks like with it."
  for (const tag of [
    `<meta name="description" content="${ownDescription}">`,
    `<link rel="canonical" href="${home}guide/getting-started">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Miragon Example">',
    '<meta property="og:title" content="Getting started | Miragon Example">',
    `<meta property="og:description" content="${ownDescription}">`,
    `<meta property="og:url" content="${home}guide/getting-started">`,
    '<meta property="og:locale" content="en_US">',
    '<meta name="twitter:card" content="summary">',
    '<meta name="twitter:title" content="Getting started | Miragon Example">',
    `<meta name="twitter:description" content="${ownDescription}">`,
  ]) {
    assert.ok(subpage.includes(tag), tag)
  }
  assert.equal(subpage.match(/<meta name="description"/g).length, 1, 'one description, the page\'s own')
  assert.match(subpage, /<link rel="preload" href="\/beispiel\/assets\/geist-latin-wght-normal\.[\w-]+\.woff2" as="font"/, 'Geist stays preloaded')
  const jsonLd = JSON.parse(subpage.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.deepEqual(jsonLd, {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Miragon Example',
    url: home,
    inLanguage: 'en-US',
    publisher: { '@type': 'Organization', name: 'Miragon GmbH', url: 'https://miragon.io/' },
  })

  const start = head('index.html')
  assert.ok(start.includes(`<link rel="canonical" href="${home}">`))
  assert.ok(start.includes('<meta property="og:description" content="A sample site that builds with the Miragon docs kit.">'), 'without its own description the global one')

  const notFound = head('404.html')
  assert.doesNotMatch(notFound, /rel="canonical"|og:url/, 'the 404 page has no address of its own')

  const urls = [...page('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, url]) => url).sort()
  assert.deepEqual(urls, ['', 'guide/booking', 'guide/diagrams', 'guide/getting-started'].map((path) => home + path))
}
