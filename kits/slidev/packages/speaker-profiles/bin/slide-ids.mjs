#!/usr/bin/env node
/**
 * Every slide carries a stable id, and nobody has to think about it.
 *
 * A profile addresses slides by the `id:` in their frontmatter, so the id has to
 * hold still: derived from a title or a position it would move the moment
 * somebody retitles a slide, inserts one above it or renumbers a chapter file,
 * and the speaker's selection would then point at a slide they never chose.
 *
 *   slide-ids --stamp    # give every unstamped slide an id
 *   slide-ids --check    # fail if one is missing, malformed or duplicated
 *   slide-ids            # list the deck with its ids
 *
 * **You normally do not need `--stamp`.** Registering the addon is enough: the
 * dev server stamps new slides when it starts, whatever the script that started
 * it is called. Use it for a deck whose parked files no entry imports (`--also`),
 * for a `predev` hook if you want the stamping to be explicit, or to fix a deck
 * that `--check` has just failed on.
 *
 * Put `--check` in CI. Never stamp in a build: a build must not mutate its own
 * sources.
 *
 * The id is `s-` plus 8 hex characters. Short enough to stay readable in a
 * frontmatter block and in a profile's `hidden` list, random so that two
 * branches adding a slide at the same time can never pick the same one.
 */
import process from 'node:process'
import { Cli } from '../src/cli/cli.mjs'

process.exitCode = await new Cli(process.argv.slice(2)).run()
