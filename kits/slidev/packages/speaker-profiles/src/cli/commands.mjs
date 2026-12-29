import path from 'node:path'
import process from 'node:process'
import { RE_ID, collectSlides, stampSlides } from '../../stamp.mjs'

const relativeToHere = file => path.relative(process.cwd(), file)
const where = row => `${relativeToHere(row.file)}:${row.start + 1}`
const name = row => row.title || '(untitled)'

function fail(messages) {
  for (const message of messages)
    console.error(message)
  return 1
}

async function stamp(deck) {
  const { stamped, unwritable, total, skipped, reason, files } = await stampSlides(deck)
  if (unwritable.length)
    return fail(unwritable.map(row => `FAIL: ${where(row)} has no writable frontmatter block (style: ${row.style})`))
  if (skipped) {
    return fail([reason === 'busy'
      ? 'slide ids: another stamping run holds the lock, nothing written'
      : `slide ids: could not take the stamping lock (${reason}), nothing written`])
  }
  for (const row of stamped)
    console.log(`  + ${row.id}  ${where(row)}  ${name(row)}`)
  console.log(stamped.length
    ? `slide ids: stamped ${stamped.length} slide(s) in ${files} file(s)`
    : `slide ids: ${total} slides, all stamped`)
  return 0
}

function idProblems(rows, slidesById) {
  const missing = rows.filter(row => !row.id)
  const malformed = rows.filter(row => row.id && !RE_ID.test(row.id))
  const duplicates = [...slidesById].filter(([, slides]) => slides.length > 1)
  return [
    ...missing.map(row => `FAIL: no id on "${name(row)}" (${where(row)})`),
    ...malformed.map(row => `FAIL: id "${row.id}" is not of the form s-xxxxxxxx (${where(row)})`),
    ...duplicates.map(([id, slides]) => `FAIL: id "${id}" used by ${slides.length} slides: ${slides.map(where).join(', ')}`),
  ]
}

async function check(deck) {
  const { rows } = await collectSlides(deck)
  const slidesById = Map.groupBy(rows.filter(row => row.id), row => row.id)
  const problems = idProblems(rows, slidesById)
  if (!problems.length) {
    console.log(`slide ids: ${rows.length} slides, ${slidesById.size} distinct ids, all stamped`)
    return 0
  }
  for (const problem of problems)
    console.error(problem)
  console.error('\nRun `slide-ids --stamp` to give every slide an id.')
  return 1
}

async function list(deck) {
  const { rows } = await collectSlides(deck)
  for (const [file, slides] of Map.groupBy(rows, row => row.file)) {
    console.log(`\n${relativeToHere(file)}`)
    for (const row of slides)
      console.log(`  ${(row.id || '(none)').padEnd(12)}  ${name(row)}`)
  }
  console.log(`\n${rows.length} slides`)
  return 0
}

export const COMMANDS = { stamp, check, list }
