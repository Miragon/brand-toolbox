// A starter validator config generated into every new deck: extends the central
// recommended preset, checked in so it is versionable and overridable per project.
export const STARTER_VALIDATOR_CONFIG = `// Miragon Slidev validator config. See @miragon/slidev-validator.
// Severities: 'off' | 'warn' | 'error'. Rules marked [required] cannot be lowered
// below 'error' here — suppress them deliberately via an 'exceptions' entry instead.
export default {
  extends: ['@miragon/slidev-validator/recommended'],
  rules: {},
  overrides: [],
  exceptions: [],
}
`

// Generated into every new deck as .claude/settings.json: registers the template repo
// as a Claude Code plugin marketplace and enables the `miragon-slidev` plugin (the
// `slides` + `excalidraw` authoring skills). autoUpdate keeps them current in the
// background; trusting the deck folder in Claude Code prompts the one-time install.
// It also registers Slidev's own `slidev-plugins` marketplace and enables the official
// `slidev` plugin (generic Slidev syntax, layouts, animations, export), straight from upstream.
// Checked in so it is versionable and a consultant can pin or disable it per project.
export const CLAUDE_SETTINGS = {
  extraKnownMarketplaces: {
    'miragon-slidev': {
      source: { source: 'github', repo: 'Miragon/brand-toolbox' },
      autoUpdate: true,
    },
    'slidev-plugins': {
      source: { source: 'github', repo: 'slidevjs/slidev' },
    },
  },
  enabledPlugins: {
    'miragon-slidev@miragon-slidev': true,
    'slidev@slidev-plugins': true,
  },
}
