import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

type Versions = Record<string, string>
type Release = {body: string | null; html_url: string}

const MANIFEST = 'packages/oxc-config/package.json'

/** The repository and the tag prefix of the releases of each Oxc package. */
const upstream = new Map([
  ['oxlint', {prefix: 'oxlint_v', repository: 'oxc-project/oxc'}],
  ['oxfmt', {prefix: 'oxfmt_v', repository: 'oxc-project/oxc'}],
  ['tsrs', {prefix: 'v', repository: 'oxc-project/tsrs'}],
])

function compareVersions(left: string, right: string): number {
  return left.localeCompare(right, 'en', {numeric: true})
}

/** The stable versions after `from`, up to and including `to`, newest first. */
function versionsBetween(all: string[], from: string, to: string): string[] {
  return all
    .filter((version) => /^\d+\.\d+\.\d+$/u.test(version))
    .filter((version) => compareVersions(version, from) > 0)
    .filter((version) => compareVersions(version, to) <= 0)
    .toSorted((left, right) => compareVersions(right, left))
}

/**
 * Makes the notes of another repository safe to post in this one. GitHub links a
 * bare issue number or commit to the repository that shows it, and notifies the
 * user that a bare `@name` mentions.
 */
function adaptNotes(notes: string, repository: string): string {
  const url = `https://github.com/${repository}`
  return notes
    .replace(/^# .*\n/u, '')
    .split(/(?<skip>```[\s\S]*?```|`[^`\n]*`|https?:\/\/[^\s<]+)/u)
    .map((part, index) =>
      // `split` puts the text that the group matched at the odd indexes.
      index % 2 === 1
        ? part
        : part
            .replaceAll('@', '@&#8203;')
            .replaceAll(
              /(?<![\w&[/])#(?<issue>\d+)\b/gu,
              `[#$<issue>](${url}/issues/$<issue>)`,
            )
            .replaceAll(
              /^- (?<commit>[\da-f]{7,40}) /gmu,
              `- [$<commit>](${url}/commit/$<commit>) `,
            ),
    )
    .join('')
    .trim()
}

/** Gets JSON, or `null` when it does not exist. */
async function getJson<T>(url: string, token?: string): Promise<T | null> {
  const response = await fetch(url, {
    headers: token ? {authorization: `Bearer ${token}`} : {},
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  return (await response.json()) as T
}

/** The upstream notes of one package, in the layout that Renovate uses. */
async function packageNotes(
  name: string,
  from: string,
  to: string,
): Promise<string> {
  const source = upstream.get(name)
  if (!source) throw new Error(`The releases of ${name} are not known`)
  const {prefix, repository} = source
  const metadata = await getJson<{versions: Record<string, unknown>}>(
    `https://registry.npmjs.org/${name}`,
  )
  const versions = versionsBetween(
    Object.keys(metadata?.versions ?? {}),
    from,
    to,
  )
  const sections = await Promise.all(
    versions.map(async (version) => {
      const release = await getJson<Release>(
        `https://api.github.com/repos/${repository}/releases/tags/${prefix}${version}`,
        process.env.GH_TOKEN,
      )
      if (!release) return `## v${version}\n\nNo release notes were published.`
      const body = adaptNotes(release.body ?? '', repository)
      return `## [v${version}](${release.html_url})\n\n${body}`
    }),
  )
  return [
    '<details>',
    `<summary>${repository} (${name}): ${from} → ${to}</summary>`,
    ...sections,
    '</details>',
  ].join('\n\n')
}

/** The notes of a release: the commits here, then the notes of each update. */
async function releaseNotes(
  commits: string,
  before: Versions,
  after: Versions,
): Promise<string> {
  const updates = await Promise.all(
    Object.entries(after).map(async ([name, to]) => {
      const from = before[name]
      return from && from !== to ? packageNotes(name, from, to) : ''
    }),
  )
  return [`## Changes\n\n${commits}`, ...updates.filter(Boolean)].join('\n\n')
}

async function git(...args: string[]): Promise<string> {
  const {stdout} = await promisify(execFile)('git', args)
  return stdout.trim()
}

async function dependenciesAt(commit: string): Promise<Versions> {
  const manifest: {dependencies: Versions} = JSON.parse(
    await git('show', `${commit}:${MANIFEST}`),
  )
  return manifest.dependencies
}

// The argument is the source commit of the previous release, if there is one.
if (import.meta.main) {
  const [previous] = process.argv.slice(2)
  const commits = await git(
    'log',
    '--format=- %s (%h)',
    previous ? `${previous}..HEAD` : 'HEAD',
    '--',
    'packages/oxc-config',
    ':!packages/oxc-config/tests',
  )
  const before = previous ? await dependenciesAt(previous) : {}
  console.log(await releaseNotes(commits, before, await dependenciesAt('HEAD')))
}

export {adaptNotes, releaseNotes, versionsBetween}
