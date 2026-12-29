import assert from 'node:assert/strict'
import {test} from 'node:test'
import {nextVersion} from '#dev/nextVersion.ts'

const before = {oxfmt: '0.84.0', oxlint: '1.99.0', tsrs: '7.1.0'}

test('the largest update raises the version once', () => {
  const commits = ['fix(deps): update oxc toolchain']
  const patch = {...before, oxlint: '1.99.1', tsrs: '7.1.1'}
  const minor = {...patch, oxfmt: '0.86.0'}
  const major = {...minor, tsrs: '8.0.0'}
  assert.equal(nextVersion('1.2.3', before, patch, commits), '1.2.4')
  assert.equal(nextVersion('1.2.3', before, minor, commits), '1.3.0')
  assert.equal(nextVersion('1.2.3', before, major, commits), '2.0.0')
})

test('a change to the settings uses the type of its commit', () => {
  const cases: [string, string[]][] = [
    ['1.2.4', ['fix: correct a rule', 'docs: explain']],
    ['1.3.0', ['fix: correct a rule', 'feat: add a rule']],
    ['2.0.0', ['feat(react)!: remove a config', 'fix: correct a rule']],
    ['2.0.0', ['fix: correct a rule\n\nBREAKING CHANGE: renamed']],
  ]
  for (const [version, commits] of cases) {
    assert.equal(nextVersion('1.2.3', before, before, commits), version)
  }
})

test('an update and a change to the settings raise the version once', () => {
  const after = {...before, oxlint: '1.100.0'}
  assert.equal(nextVersion('1.2.3', before, after, ['feat: a rule']), '1.3.0')
})

test('a prerelease is refused', () => {
  const after = {...before, oxlint: '2.0.0-beta.1'}
  assert.throws(() => nextVersion('1.2.3', before, after, []), /Not a stable/u)
})
