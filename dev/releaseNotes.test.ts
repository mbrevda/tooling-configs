import assert from 'node:assert/strict'
import {test} from 'node:test'
import {adaptNotes, releaseNotes, versionsBetween} from '#dev/releaseNotes.ts'

test('each stable version after the previous one is included', () => {
  const all = ['1.9.0', '1.98.0', '1.99.0', '1.100.0-beta.1', '1.99.1']
  assert.deepEqual(
    versionsBetween([...all, '1.100.0', '1.101.0'], '1.98.0', '1.100.0'),
    ['1.100.0', '1.99.1', '1.99.0'],
  )
})

test('issues and commits link to the upstream repository', () => {
  assert.equal(
    adaptNotes('- 4085fcf linter: Fix a rule (#32339) (Name)', 'org/repo'),
    '- [4085fcf](https://github.com/org/repo/commit/4085fcf) linter: Fix a rule' +
      ' ([#32339](https://github.com/org/repo/issues/32339)) (Name)',
  )
})

test('a mention does not notify a user', () => {
  assert.equal(
    adaptNotes('by @name, for `@yield`', 'org/repo'),
    'by @&#8203;name, for `@yield`',
  )
})

test('links, code and the title of upstream notes', () => {
  const link = 'See [#12] and https://github.com/org/repo/pull/3#4.'
  const definition = '[#12]: https://github.com/org/repo/pull/12'
  const code = '```sh\nnpm install a@1 # 5 #6\n```'
  const notes = [link, code, definition].join('\n\n')
  assert.equal(adaptNotes(`# tool 7.1.0\n\n${notes}`, 'org/repo'), notes)
})

test('a release without an Oxc update lists only the commits', async () => {
  const versions = {oxlint: '1.99.0'}
  assert.equal(
    await releaseNotes('- feat: turn off a rule (abc1234)', versions, versions),
    '## Changes\n\n- feat: turn off a rule (abc1234)',
  )
})
