import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { PACKAGE_DIR } from './support.mjs'

const { QUERY_WERT_MAX, calAdressen } = await import(pathToFileURL(join(PACKAGE_DIR, 'theme/cal-adresse.mjs')).href)
const buchung = { calOrigin: 'https://cal.miragon.io', calUser: 'ada-example', slug: '15min', dark: false, namensraum: 'miragon' }

test('without a query the booking page has the same addresses as before the query existed', () => {
  assert.deepEqual(calAdressen(buchung), {
    link: 'https://cal.miragon.io/ada-example/15min',
    einbettung: 'https://cal.miragon.io/ada-example/15min/embed?embed=miragon&embedType=inline&theme=light',
  })
  assert.equal(calAdressen({ ...buchung, dark: true, query: {} }).einbettung, 'https://cal.miragon.io/ada-example/15min/embed?embed=miragon&embedType=inline&theme=dark')
})

test('a query goes to the frame and to the link, encoded as the Miragon Hub and embed.js encode it', () => {
  const referenz = 'eyJ2IjoyfQ.' + 'A'.repeat(43)
  const { link, einbettung } = calAdressen({ ...buchung, query: { 'metadata[hubRef]': referenz } })
  assert.equal(link, `https://cal.miragon.io/ada-example/15min?metadata%5BhubRef%5D=${referenz}`)
  assert.equal(einbettung, `https://cal.miragon.io/ada-example/15min/embed?embed=miragon&embedType=inline&theme=light&metadata%5BhubRef%5D=${referenz}`)
  assert.equal(new URL(einbettung).searchParams.get('metadata[hubRef]'), referenz)
})

test('a query cannot change the embedding and drops what is not a short string', () => {
  const { link, einbettung } = calAdressen({
    ...buchung,
    query: { embed: 'fremd', embedType: 'popup', theme: 'dark', leer: '', zahl: 1, lang: 'x'.repeat(QUERY_WERT_MAX + 1), ['k'.repeat(101)]: 'v', passt: 'x'.repeat(QUERY_WERT_MAX) },
  })
  const parameter = new URL(einbettung).searchParams
  assert.deepEqual(parameter.getAll('embed'), ['miragon'])
  assert.deepEqual(parameter.getAll('embedType'), ['inline'])
  assert.deepEqual(parameter.getAll('theme'), ['light'])
  assert.deepEqual([...parameter.keys()], ['embed', 'embedType', 'theme', 'passt'])
  assert.deepEqual([...new URL(link).searchParams.keys()], ['passt'])
})

test('CalBooking builds both addresses with calAdressen and reports a booking without its data', () => {
  const vue = readFileSync(join(PACKAGE_DIR, 'theme/CalBooking.vue'), 'utf8')
  assert.match(vue, /import \{ calAdressen \} from "\.\/cal-adresse\.mjs"/)
  assert.match(vue, /defineEmits<\{ booked: \[\] \}>\(\)/)
  assert.match(vue, /case "bookingSuccessfulV2":\s*emit\("booked"\)\s*break/)
  assert.doesNotMatch(vue, /emit\("booked",/, 'booked carries no data')
})
