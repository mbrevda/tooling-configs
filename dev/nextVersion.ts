import {execFile} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {promisify} from 'node:util'

/** The number of releases that fit between two oxlint patch versions. */
const REVISIONS = 1000

/**
 * The next version of `@mbrevda/oxc-config`, which has the major and minor
 * versions of oxlint. The patch version is the oxlint patch times 1000, plus the
 * number of earlier releases for the same oxlint version. oxlint 1.99.0 gives
 * 1.99.0, then 1.99.1, and oxlint 1.99.1 gives 1.99.1000.
 */
function nextVersion(oxlint: string, tags: string[]): string {
  const match = /^(?<minor>\d+\.\d+)\.(?<patch>\d+)$/u.exec(oxlint)
  if (!match?.groups) throw new Error(`Not a stable oxlint version: ${oxlint}`)
  const {minor, patch} = match.groups
  const first = Number(patch) * REVISIONS
  const prefix = `v${minor}.`
  const used = tags
    .filter((tag) => tag.startsWith(prefix))
    .map((tag) => Number(tag.slice(prefix.length)))
    .filter((number) => number >= first && number < first + REVISIONS)
  const next = Math.max(first - 1, ...used) + 1
  if (next >= first + REVISIONS) {
    throw new Error(`No revision is left for oxlint ${oxlint}`)
  }
  return `${minor}.${next}`
}

if (import.meta.main) {
  const manifest: {dependencies: {oxlint: string}} = JSON.parse(
    await readFile('packages/oxc-config/package.json', 'utf8'),
  )
  const {stdout} = await promisify(execFile)('git', ['tag', '--list'])
  console.log(nextVersion(manifest.dependencies.oxlint, stdout.split('\n')))
}

export {nextVersion}
