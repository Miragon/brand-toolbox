import { linesWhere, withoutNotes } from '../text.mjs'

const EMOJI = /\p{Extended_Pictographic}/u

/** 1-based line numbers of every em-dash outside speaker notes. */
export function findEmDashes(source) {
  return linesWhere(withoutNotes(source), (line) => line.includes('—'))
}

/** 1-based line numbers of every emoji outside speaker notes. */
export function findEmojis(source) {
  return linesWhere(withoutNotes(source), (line) => EMOJI.test(line))
}
