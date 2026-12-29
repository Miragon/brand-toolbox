import { CheckCommand } from './check-command.mjs'
import { CommandLine, USAGE } from './command-line.mjs'
import { ListCommand } from './list-command.mjs'
import { StampCommand } from './stamp-command.mjs'

const COMMANDS = { stamp: StampCommand, check: CheckCommand, list: ListCommand }

/** One call of the `slide-ids` command. */
export class Cli {
  #argv

  constructor(argv) {
    this.#argv = argv
  }

  /** Returns the exit code. */
  async run() {
    let command
    try {
      const commandLine = new CommandLine(this.#argv)
      if (commandLine.wantsHelp) {
        console.log(USAGE)
        return 0
      }
      command = new COMMANDS[commandLine.mode](commandLine.deck)
    }
    catch (error) {
      console.error(`${error.message}\n\n${USAGE}`)
      return 2
    }
    return command.run()
  }
}
