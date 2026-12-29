/**
 * Navigation that steps over the switched-off slides.
 *
 * Slidev's built-in shortcuts carry stable names, and a shortcuts setup gets
 * the whole array and returns it. So we do not rebind keys and we do not
 * rebuild the magicKeys combinations: we map over the array and swap `fn` on
 * the ten navigation entries. Everything else, including the guard that warns
 * when a setup drops the base shortcuts, keeps working.
 */
import type { NavOperations, ShortcutOptions } from '@slidev/types'
import { useNav } from '@slidev/client'
import { SkippingNavigation } from '../src/skipping-navigation'
import { editable, isSlideOff } from '../state'

const REPLACED = {
  next_space: 'next',
  prev_space: 'prev',
  next_right: 'next',
  prev_left: 'prev',
  next_page_key: 'next',
  prev_page_key: 'prev',
  next_down: 'nextSlide',
  prev_up: 'prevSlide',
  next_shift: 'nextSlide',
  prev_shift: 'prevSlide',
} as const

const isReplaced = (name: string | undefined): name is keyof typeof REPLACED => !!name && name in REPLACED

export default function (context: NavOperations, shortcuts: ShortcutOptions[]) {
  const nav = useNav()

  // Editing keeps normal navigation, so a switched-off slide stays reachable
  // and can be turned back on. That is the play view with the controls on
  // screen only: the presenter window is presenting and keeps skipping.
  const editing = () => editable.value && nav.isPlaying.value
  const navigation = new SkippingNavigation({
    nav,
    builtIn: context,
    isSkipped: no => !editing() && isSlideOff(nav.slides.value, no),
  })

  return shortcuts.map((shortcut) => {
    const { name } = shortcut
    return isReplaced(name) ? { ...shortcut, fn: () => navigation[REPLACED[name]]() } : shortcut
  })
}
