import {base, mergeConfigs, node} from '@mbrevda/oxc-config/oxlint'

export default mergeConfigs(base, node, {
  ignorePatterns: ['**/dist/**'],
  overrides: [
    {
      // These scripts are entrypoints, and nothing calls `require()` on them.
      files: ['dev/**/*.ts'],
      rules: {'node/no-top-level-await': 'off'},
    },
    {
      // The runner waits for each test, so the tests do not wait for the
      // promises from `test` and `describe`.
      files: ['**/*.test.ts'],
      rules: {'typescript/no-floating-promises': 'off'},
    },
  ],
})
