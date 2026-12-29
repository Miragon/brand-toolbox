import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const STARTER_CONFIG = `// Miragon Slidev validator config. See @miragon/slidev-validator.
// Severities: 'off' | 'warn' | 'error'. Rules marked [required] cannot be lowered
// below 'error' here — suppress them deliberately via an 'exceptions' entry instead.
export default {
  extends: ['@miragon/slidev-validator/recommended'],
  rules: {
    // 'no-nested-bullets': 'warn',
    // 'slide-number-overlap': 'off',
  },
  overrides: [
    // { files: ['deck/chapter/99-legacy/**'], rules: { 'element-overflow': 'off' } },
  ],
  exceptions: [
    // { rule: 'card-white', files: ['deck/chapter/07-*/**'], reason: 'Customer logo tile', ticket: 'ABC-123', expires: '2026-12-31' },
  ],
}
`

/** `init`: write a starter slidev-validator.config.mjs. */
export class InitCommand {
  run() {
    const target = join(process.cwd(), 'slidev-validator.config.mjs')
    if (existsSync(target)) {
      console.log('slidev-validator.config.mjs already exists — leaving it untouched.')
      return 0
    }
    writeFileSync(target, STARTER_CONFIG)
    console.log('Wrote slidev-validator.config.mjs (extends @miragon/slidev-validator/recommended).')
    return 0
  }
}
