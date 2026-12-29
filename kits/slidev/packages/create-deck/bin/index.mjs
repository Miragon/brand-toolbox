#!/usr/bin/env node
import { Cli } from '../src/cli.mjs'

try {
  process.exitCode = await new Cli(process.argv.slice(2)).run()
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
}
