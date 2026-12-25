import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { BUILD_DIR, loadConfig, miragonDocsCall, newSite } from './support.mjs'

after(() => rmSync(BUILD_DIR, { recursive: true, force: true }))

const SITE_URL = 'https://miragon.github.io'
const options = (extra = {}) => ({ repo: 'Miragon/bpmn-cli', siteUrl: SITE_URL, title: 'Miragon bpmn-cli', description: 'Global sentence.', ...extra })
const GEIST = 'assets/geist-latin-wght-normal.AbC-12.woff2'

// What VitePress hands to transformHead while it renders one page (renderPage in vitepress/dist/node).
function headOf(config, relativePath, { title = 'Page | Miragon bpmn-cli', description = 'Page sentence.', head = [] } = {}) {
  return config.transformHead({ page: relativePath, assets: [`/${GEIST}`], pageData: { relativePath }, title, description, head })
}

const meta = (head, key) => head.find(([tag, attributes]) => tag === 'meta' && (attributes.property ?? attributes.name) === key)?.[1].content
const canonical = (head) => head.find(([tag, attributes]) => tag === 'link' && attributes.rel === 'canonical')?.[1].href
const jsonLd = (head) => JSON.parse(head.find(([tag, attributes]) => tag === 'script' && attributes.type === 'application/ld+json')[2])

for (const { docsBase, base } of [{ docsBase: '/bpmn-cli/', base: '/bpmn-cli/' }, { docsBase: undefined, base: '/' }]) {
  for (const { lang, locale } of [{ lang: 'en-US', locale: 'en_US' }, { lang: 'de-DE', locale: 'de_DE' }]) {
    test(`seo: ${lang}, DOCS_BASE ${docsBase ?? 'unset'}: canonical, previews and JSON-LD on start page, subpage and 404`, async () => {
      const site = newSite('seo')
      const c = await loadConfig(site, miragonDocsCall(options({ lang })), { DOCS_BASE: docsBase })
      const home = `${SITE_URL}${base}`
      assert.equal(c.sitemap.hostname, home, 'VitePress appends page paths to hostname without base')

      const start = headOf(c, 'index.md', { title: 'Miragon bpmn-cli', description: 'Global sentence.' })
      assert.deepEqual(start[0], ['link', { rel: 'preload', href: `/${GEIST}`, as: 'font', type: 'font/woff2', crossorigin: '' }], 'Geist stays preloaded')
      assert.equal(canonical(start), home)
      assert.equal(meta(start, 'og:url'), home)
      assert.equal(meta(start, 'og:title'), 'Miragon bpmn-cli')

      const subpage = headOf(c, 'guide/getting-started.md')
      assert.equal(canonical(subpage), `${home}guide/getting-started`, 'clean URL: no .html')
      assert.deepEqual(
        Object.fromEntries(['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:locale', 'twitter:card', 'twitter:title', 'twitter:description'].map((key) => [key, meta(subpage, key)])),
        {
          'og:type': 'website',
          'og:site_name': 'Miragon bpmn-cli',
          'og:title': 'Page | Miragon bpmn-cli',
          'og:description': 'Page sentence.',
          'og:url': `${home}guide/getting-started`,
          'og:locale': locale,
          'twitter:card': 'summary',
          'twitter:title': 'Page | Miragon bpmn-cli',
          'twitter:description': 'Page sentence.',
        },
      )
      assert.equal(meta(subpage, 'og:image'), undefined, 'no default image: the CI has no neutral one yet')
      assert.equal(meta(subpage, 'twitter:image'), undefined)
      assert.deepEqual(jsonLd(subpage), {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Miragon bpmn-cli',
        url: home,
        inLanguage: lang,
        publisher: { '@type': 'Organization', name: 'Miragon GmbH', url: 'https://miragon.io/' },
      })

      assert.equal(canonical(headOf(c, 'guide/index.md')), `${home}guide/`, 'index is the folder')

      const notFound = headOf(c, '404.md', { title: '404 | Miragon bpmn-cli', description: 'Not Found' })
      assert.equal(canonical(notFound), undefined, 'the 404 page has no canonical')
      assert.equal(meta(notFound, 'og:url'), undefined)
      assert.equal(meta(notFound, 'og:locale'), locale)
    })
  }
}

test('seo: ogImage as a path under public/ gets siteUrl and base, a https address stays, the large card follows', async () => {
  const site = newSite('seo-image')
  const withPath = await loadConfig(site, miragonDocsCall(options({ ogImage: '/og-image.png' })), { DOCS_BASE: '/bpmn-cli/' })
  const head = headOf(withPath, 'guide/getting-started.md')
  assert.equal(meta(head, 'og:image'), 'https://miragon.github.io/bpmn-cli/og-image.png')
  assert.equal(meta(head, 'twitter:image'), 'https://miragon.github.io/bpmn-cli/og-image.png')
  assert.equal(meta(head, 'twitter:card'), 'summary_large_image')

  const withAddress = await loadConfig(site, miragonDocsCall(options({ ogImage: 'https://cdn.example.org/preview.png' })), { DOCS_BASE: '/bpmn-cli/' })
  assert.equal(meta(headOf(withAddress, 'index.md'), 'og:image'), 'https://cdn.example.org/preview.png')
})

test('seo: a tag the page already has in its head wins over the kit', async () => {
  const site = newSite('seo-head')
  const c = await loadConfig(site, miragonDocsCall(options({ ogImage: '/og-image.png' })))
  const own = [
    ['meta', { property: 'og:image', content: 'https://example.org/own.png' }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
    ['link', { rel: 'canonical', href: 'https://example.org/elsewhere' }],
  ]
  const head = headOf(c, 'guide/getting-started.md', { head: own })
  assert.equal(meta(head, 'og:image'), undefined)
  assert.equal(meta(head, 'twitter:card'), undefined)
  assert.equal(canonical(head), undefined)
  assert.equal(meta(head, 'twitter:image'), 'https://miragon.github.io/og-image.png', 'the rest stays')
})

test('seo: a sitemap passed through wins over the kit', async () => {
  const site = newSite('seo-sitemap')
  const c = await loadConfig(site, miragonDocsCall(options({ sitemap: { hostname: 'https://docs.example.org/', lastmodDateOnly: true } })), { DOCS_BASE: '/bpmn-cli/' })
  assert.deepEqual(c.sitemap, { hostname: 'https://docs.example.org/', lastmodDateOnly: true })
})

test('seo: a missing or wrong siteUrl and a wrong ogImage abort with a clear message', async () => {
  const site = newSite('seo-errors')
  const { siteUrl: _siteUrl, ...withoutSiteUrl } = options()
  await assert.rejects(loadConfig(site, miragonDocsCall(withoutSiteUrl)), /siteUrl fehlt\. Setze die öffentliche Adresse der Doku ohne Pfad/)
  for (const wrong of ['https://miragon.github.io/bpmn-cli/', 'http://miragon.github.io', 'miragon.github.io', 'https://miragon.github.io?x=1', '']) {
    await assert.rejects(
      loadConfig(site, miragonDocsCall(options({ siteUrl: wrong }))),
      (error) => error.message.includes(`siteUrl ist "${wrong}", erwartet ist eine https-Adresse ohne Pfad`),
      wrong,
    )
  }
  const trailingSlash = await loadConfig(site, miragonDocsCall(options({ siteUrl: `${SITE_URL}/` })), { DOCS_BASE: '/bpmn-cli/' })
  assert.equal(trailingSlash.sitemap.hostname, 'https://miragon.github.io/bpmn-cli/')
  for (const wrong of ['og-image.png', 'http://example.org/x.png', '//example.org/x.png']) {
    await assert.rejects(loadConfig(site, miragonDocsCall(options({ ogImage: wrong }))), /ogImage ist ".*", erwartet ist ein Pfad unter public\//, wrong)
  }
})
