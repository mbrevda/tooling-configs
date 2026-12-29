import type {OxfmtConfig} from 'oxfmt'

/** The shared format. A project spreads it and adds its own settings. */
const config: OxfmtConfig = {
  bracketSpacing: false,
  embeddedLanguageFormatting: 'auto',
  jsxSingleQuote: true,
  objectWrap: 'collapse',
  printWidth: 80,
  semi: false,
  singleQuote: true,
  sortImports: {
    groups: [
      ['type-import', 'value-builtin', 'value-external'],
      ['type-internal', 'value-internal'],
      [
        'type-parent',
        'type-sibling',
        'type-index',
        'value-parent',
        'value-sibling',
        'value-index',
      ],
      'unknown',
    ],
    newlinesBetween: false,
  },
}

export default config
