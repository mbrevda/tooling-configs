import assert from 'node:assert/strict'
import {test} from 'node:test'
import {nextVersion} from '#dev/nextVersion.ts'

test('the first release has the oxlint version', () => {
  assert.equal(nextVersion('1.100.0', ['', 'v1.99.0', 'v1.99.1']), '1.100.0')
})

test('a second release for the same oxlint version adds a revision', () => {
  assert.equal(nextVersion('1.99.0', ['v1.99.0']), '1.99.1')
  assert.equal(nextVersion('1.99.0', ['v1.99.9', 'v1.99.10']), '1.99.11')
})

test('an oxlint patch is newer than each revision before it', () => {
  assert.equal(nextVersion('1.99.1', ['v1.99.0', 'v1.99.1']), '1.99.1000')
  assert.equal(nextVersion('1.99.1', ['v1.99.1000']), '1.99.1001')
})

test('a similar minor version is not counted', () => {
  assert.equal(nextVersion('1.9.0', ['v1.99.0', 'v1.90.3']), '1.9.0')
})

test('a prerelease of oxlint is refused', () => {
  assert.throws(() => nextVersion('2.0.0-beta.1', []), /Not a stable/u)
})

test('a version without a free revision is refused', () => {
  assert.throws(() => nextVersion('1.99.0', ['v1.99.999']), /No revision/u)
})
