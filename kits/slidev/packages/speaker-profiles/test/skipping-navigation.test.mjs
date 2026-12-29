import assert from 'node:assert/strict'
import test from 'node:test'
import { SkippingNavigation } from '../src/skipping-navigation.ts'

function deck({ at, slides = 5, skipped = [], clicks = 0, clicksTotal = 0 }) {
  const calls = []
  const nav = {
    currentSlideNo: { value: at },
    slides: { value: Array.from({ length: slides }) },
    clicks: { value: clicks },
    clicksStart: { value: 0 },
    clicksTotal: { value: clicksTotal },
    go: (...target) => calls.push(target),
  }
  const builtIn = { next: () => calls.push('next click'), prev: () => calls.push('previous click') }
  return { calls, navigation: new SkippingNavigation({ nav, builtIn, isSkipped: no => skipped.includes(no) }) }
}

test('next and previous step over switched-off slides', () => {
  const { calls, navigation } = deck({ at: 3, skipped: [2, 4] })
  navigation.next()
  navigation.prev()
  assert.deepEqual(calls, [[5], [1, Number.MAX_SAFE_INTEGER]])
})

test('the clicks of the current slide come first', () => {
  const { calls, navigation } = deck({ at: 3, clicks: 1, clicksTotal: 2 })
  navigation.next()
  navigation.prev()
  assert.deepEqual(calls, ['next click', 'previous click'])
})

test('changing the slide ignores its clicks', () => {
  const { calls, navigation } = deck({ at: 3, clicks: 1, clicksTotal: 2 })
  navigation.nextSlide()
  navigation.prevSlide()
  assert.deepEqual(calls, [[4], [2]])
})

test('it stays where it is when nothing is left in that direction', () => {
  const { calls, navigation } = deck({ at: 3, skipped: [1, 2, 4, 5] })
  navigation.next()
  navigation.prev()
  assert.deepEqual(calls, [])
})
