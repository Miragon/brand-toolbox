#!/usr/bin/env node
// hub-template: add the training hub to a deck, and scaffold and build a
// customer page.
//
//   hub-template init [--title <text>] [--locale <de|en>] [--slug <slug>]
//                         add the training hub to the deck in the current
//                         directory (scaffold.mjs); create-slidev-deck --hub runs it
//   hub-template new <slug> --name "<customer>"
//                         write ./hub-<slug>, a customer page (kundenseite.mjs)
//   hub-template bauen [--probe]
//                         the Netlify build of a customer page, run by its
//                         netlify.toml: checks the password first (auslieferung/)
//   hub-template nachpruefen
//                         the daily check of a published customer page, run by
//                         the CI of its repo (auslieferung/nachpruefen.mjs)
//
// `sync` and `check` (the copy in netlify/lib/hub/, until 0.6) only fail now.

import { Cli } from "../src/cli/cli.mjs";

const cli = new Cli(process.argv);
if (cli.wasStartedAs(import.meta.url)) process.exitCode = await cli.run();
