import {fileURLToPath} from 'node:url'
import type {OxlintConfig} from 'oxlint'

/** The rules for every project. */
const base: OxlintConfig = {
  categories: {
    correctness: 'error',
    perf: 'error',
    restriction: 'error',
    style: 'error',
  },
  env: {builtin: true},
  // The brace policy is in a local plugin, because `eslint/curly` cannot
  // express it. The path is absolute, so it does not depend on the project that
  // loads this config.
  jsPlugins: [fileURLToPath(new URL('braces.js', import.meta.url))],
  options: {
    reportUnusedDisableDirectives: 'error',
    respectEslintDisableDirectives: false,
    typeAware: true,
    typeCheck: true,
  },
  overrides: [{files: ['**/*.d.ts'], rules: {'import/unambiguous': 'off'}}],
  plugins: [
    'eslint',
    'typescript',
    'oxc',
    'import',
    'jsdoc',
    'promise',
    'unicorn',
  ],
  rules: {
    'braces/chain-requires-braces': 'error',
    'braces/multi-or-nest': 'error',
    'braces/no-lone-declaration': 'error',
    'eslint/arrow-body-style': ['error', 'as-needed'],
    'eslint/capitalized-comments': 'off',
    'eslint/curly': 'off',
    'eslint/func-style': ['error', 'declaration', {allowArrowFunctions: true}],
    'eslint/id-length': 'off',
    'eslint/init-declarations': 'off',
    'eslint/max-params': 'off',
    'eslint/max-statements': 'off',
    'eslint/no-console': 'off',
    'eslint/no-continue': 'off',
    'eslint/no-magic-numbers': 'off',
    'eslint/no-nested-ternary': 'off',
    'eslint/no-restricted-imports': [
      'error',
      {patterns: [{regex: String.raw`^\.\.?/`}]},
    ],
    'eslint/no-ternary': 'off',
    'eslint/no-undefined': 'off',
    'eslint/one-var': 'off',
    'eslint/prefer-named-capture-group': 'off',
    'eslint/sort-imports': ['error', {ignoreDeclarationSort: true}],
    'import/consistent-type-specifier-style': 'off',
    'import/extensions': ['error', {ignorePackages: true}],
    'import/no-cycle': 'error',
    'import/no-default-export': 'off',
    'import/no-named-export': 'off',
    'import/prefer-default-export': 'off',
    'oxc/no-async-await': 'off',
    'oxc/no-map-spread': 'off',
    'oxc/no-optional-chaining': 'off',
    'oxc/no-rest-spread-properties': 'off',
    'promise/prefer-await-to-callbacks': 'off',
    'promise/prefer-await-to-then': 'off',
    'typescript/consistent-type-definitions': ['error', 'type'],
    'typescript/no-import-type-side-effects': 'error',
    'typescript/no-magic-numbers': 'off',
    'typescript/prefer-regexp-exec': 'off',
    'typescript/promise-function-async': 'off',
    'unicorn/catch-error-name': ['error', {name: 'err'}],
    'unicorn/filename-case': ['error', {case: 'camelCase'}],
    'unicorn/no-null': 'off',
    'unicorn/switch-case-braces': ['error', 'avoid'],
  },
}

/** The additions for code that runs in Node. */
const node: OxlintConfig = {
  globals: {process: 'readonly'},
  overrides: [
    {files: ['*.{js,mjs,ts}'], rules: {'import/no-nodejs-modules': 'off'}},
    {
      // `node --test` runs the test files and nothing calls `require()` on
      // them, so a top-level `await` is safe.
      files: ['test/**/*.ts'],
      rules: {'node/no-top-level-await': 'off'},
    },
  ],
  plugins: ['node'],
}

/** The additions for React. */
const react: OxlintConfig = {
  overrides: [
    {
      files: ['*.jsx', '*.tsx'],
      rules: {
        'react/jsx-max-depth': 'off',
        'react/jsx-props-no-spreading': 'off',
        'unicorn/filename-case': ['error', {case: 'pascalCase'}],
      },
    },
  ],
  plugins: ['react'],
  rules: {
    'react/forbid-component-props': 'off',
    'react/immutability': 'error',
    'react/jsx-filename-extension': [
      'error',
      {allow: 'as-needed', extensions: ['.jsx', '.tsx']},
    ],
    'react/jsx-no-literals': 'off',
    'react/no-multi-comp': 'off',
    'react/no-unknown-property': [
      'error',
      {
        // The WebMCP form attributes, which the rule reports as unknown by
        // default.
        ignore: [
          'toolautosubmit',
          'tooldescription',
          'toolname',
          'toolparamdescription',
        ],
      },
    ],
    'react/preserve-manual-memoization': 'error',
    'react/purity': 'error',
    'react/refs': 'error',
    'react/rules-of-hooks': 'error',
    'react/set-state-in-effect': 'error',
    'react/set-state-in-render': 'error',
    'react/static-components': 'error',
    'react/use-memo': 'error',
  },
}

function mergeField(current: unknown, next: unknown): unknown {
  if (Array.isArray(current) && Array.isArray(next)) {
    return [...new Set<unknown>([...current, ...next])]
  }
  if (Array.isArray(next) || typeof next !== 'object') return next
  return {...(current as object | undefined), ...next}
}

/**
 * Merges configs from left to right. Lists are joined, and a later rule or
 * setting replaces an earlier one with the same name.
 *
 * It is used instead of `extends`, which ignores `env`, `globals`, and
 * `ignorePatterns`.
 */
function mergeConfigs(...configs: OxlintConfig[]): OxlintConfig {
  const merged: Record<string, unknown> = {}
  for (const config of configs) {
    for (const [field, value] of Object.entries(config)) {
      merged[field] = mergeField(merged[field], value)
    }
  }
  return merged
}

export {base, mergeConfigs, node, react}
