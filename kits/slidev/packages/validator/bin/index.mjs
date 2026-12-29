#!/usr/bin/env node
/**
 * The `slidev-validator` CLI — a thin wrapper over src/cli/.
 *
 *   slidev-validator                 run source rules (fast, no browser)
 *   slidev-validator --rendered      also boot Slidev + Chromium and run rendered rules
 *   slidev-validator init            write a starter slidev-validator.config.mjs
 *   slidev-validator migrate         adopt the validator in an existing deck (config + scripts)
 *   slidev-validator rules           list every rule id, type, category, and default severity
 *
 * Flags: --entry <file>, --pages "4-6", --port 3030, --format json, --config <path>,
 *        --max-warnings <n>, -v/--version, -h/--help.
 *
 * Exit code is non-zero on any error-severity violation, an expired exception, a
 * config error, or more warnings than --max-warnings (default: unlimited).
 */

import { Cli } from '../src/cli/cli.mjs'

new Cli()
  .run(process.argv.slice(2))
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err instanceof Error ? err.stack || err.message : err)
    process.exit(1)
  })
