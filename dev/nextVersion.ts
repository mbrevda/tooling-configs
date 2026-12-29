import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {type Versions, dependenciesAt} from '#dev/dependencies.ts'

const levels = ['patch', 'minor', 'major'] as const
type Level = (typeof levels)[number]

function parse(version: string): [number, number, number] {
  const match = /^(\d+)\.(\d+)\.(\d+)$/u.exec(version)
  if (!match) throw new Error(`Not a stable version: ${version}`)
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

/** The first part of the version that differs, also for a 0.x version. */
function dependencyLevel(from: string, to: string): Level {
  const [oldMajor, oldMinor] = parse(from)
  const [major, minor] = parse(to)
  if (major !== oldMajor) return 'major'
  return minor === oldMinor ? 'patch' : 'minor'
}

/** The level of a commit message in the Conventional Commits format. */
function commitLevel(message: string): Level {
  if (/^\w+(?:\([^)]*\))?!:|^BREAKING[ -]CHANGE:/mu.test(message)) {
    return 'major'
  }
  return /^feat(?:\([^)]*\))?:/u.test(message) ? 'minor' : 'patch'
}

/**
 * The next version of the package. The largest change since the last release
 * raises the version once, however many packages and commits changed.
 */
function nextVersion(
  last: string,
  before: Versions,
  after: Versions,
  commits: string[],
): string {
  const found = new Set<Level>(commits.map((message) => commitLevel(message)))
  for (const [name, to] of Object.entries(after)) {
    const from = before[name]
    if (from && from !== to) found.add(dependencyLevel(from, to))
  }
  const [major, minor, patch] = parse(last)
  if (found.has('major')) return `${major + 1}.0.0`
  if (found.has('minor')) return `${major}.${minor + 1}.0`
  return `${major}.${minor}.${patch + 1}`
}

// The argument is the tag of the last release, if there is one.
if (import.meta.main) {
  const [latest] = process.argv.slice(2)
  if (latest) {
    const {stdout} = await promisify(execFile)('git', [
      'log',
      '-z',
      '--format=%B',
      `${latest}..HEAD`,
      '--',
      'packages/tooling-configs',
      ':!packages/tooling-configs/tests',
    ])
    const commits = stdout.split('\0').filter(Boolean)
    const before = await dependenciesAt(latest)
    const after = await dependenciesAt('HEAD')
    console.log(nextVersion(latest.slice(1), before, after, commits))
  } else {
    console.log('1.0.0')
  }
}

export {nextVersion}
