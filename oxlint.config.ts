import {base, mergeConfigs, node} from '@mbrevda/tooling-configs/oxlint'

export default mergeConfigs(base, node, {
  ignorePatterns: ['**/dist/**'],
  overrides: [
    {
      // These scripts are entrypoints, and nothing calls `require()` on them.
      files: ['dev/**/*.ts'],
      rules: {'node/no-top-level-await': 'off'},
    },
    {
      // Scripts and tests get their settings from the environment.
      files: ['dev/**/*.ts', '**/*.test.ts'],
      rules: {'node/no-process-env': 'off'},
    },
    {
      // The runner waits for each test, so the tests do not wait for the
      // promises from `test` and `describe`.
      files: ['**/*.test.ts'],
      rules: {'typescript/no-floating-promises': 'off'},
    },
  ],
})
