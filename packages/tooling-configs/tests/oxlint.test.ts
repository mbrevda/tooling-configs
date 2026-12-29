import {base, mergeConfigs, node, react} from '@mbrevda/tooling-configs/oxlint'
import assert from 'node:assert/strict'
import {test} from 'node:test'

test('lists are joined without duplicates', () => {
  const merged = mergeConfigs(base, node, react, {plugins: ['node', 'vitest']})
  assert.deepEqual(merged.plugins, [
    ...(base.plugins ?? []),
    'node',
    'react',
    'vitest',
  ])
  assert.equal(merged.jsPlugins?.length, 1)
})

test('a later rule replaces an earlier rule and keeps the others', () => {
  const merged = mergeConfigs(base, {rules: {'eslint/no-console': 'error'}})
  assert.equal(merged.rules?.['eslint/no-console'], 'error')
  assert.equal(merged.rules?.['unicorn/no-null'], 'off')
})

test('the fields that `extends` ignores are kept', () => {
  const merged = mergeConfigs(base, node, {
    env: {browser: true},
    globals: {EXAMPLE: 'readonly'},
    ignorePatterns: ['dist/**'],
  })
  assert.deepEqual(merged.env, {browser: true, builtin: true})
  assert.deepEqual(merged.globals, {EXAMPLE: 'readonly', process: 'readonly'})
  assert.deepEqual(merged.ignorePatterns, ['dist/**'])
})

test('the shared configs are not changed by a merge', () => {
  const before = structuredClone(base)
  mergeConfigs(base, react, {rules: {'unicorn/no-null': 'error'}})
  assert.deepEqual(base, before)
})
