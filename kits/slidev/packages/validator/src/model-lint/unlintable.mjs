import { Headline } from '../headline.mjs'

/** Something keeps the model from being linted. That is a finding too: no model is skipped silently. */
export class Unlintable extends Error {
  /** The result of `step`, or an Unlintable that names the problem. */
  static async ifThrows(problem, step) {
    try {
      return await step()
    } catch (err) {
      throw new Unlintable(`${problem}: ${new Headline(err)}`)
    }
  }
}
