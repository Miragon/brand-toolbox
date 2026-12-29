export const USAGE = `slide-ids - stable ids for the slides of a Slidev deck

  slide-ids [--check | --stamp] [options]

  --stamp            write an id into every slide that has none
  --check            exit 1 if an id is missing, malformed or duplicated
  (neither)          list the deck with its ids

  --entry <file>     the deck entry (default: slides.md, else deck/slides.md)
  --also <glob>      additionally parse files no entry imports, relative to the
                     deck root; repeatable. Supports * and **. Use it when the
                     deck parks a chapter by removing its src: line, so the
                     parked file keeps its ids instead of coming back as new
                     slides for every speaker.
  --help
`

export function parseArgs(argv) {
  const options = { mode: 'list', entry: undefined, also: [] }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--stamp')
      options.mode = 'stamp'
    else if (arg === '--check')
      options.mode = 'check'
    else if (arg === '--entry')
      options.entry = argv[++i]
    else if (arg === '--also')
      options.also.push(argv[++i])
    else if (arg === '--help' || arg === '-h')
      options.help = true
    else
      throw new Error(`unknown argument "${arg}"`)
  }
  return options
}
