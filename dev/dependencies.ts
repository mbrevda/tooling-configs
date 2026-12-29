import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

type Versions = Record<string, string>

/** The dependencies of the Oxc package at a commit. */
async function dependenciesAt(commit: string): Promise<Versions> {
  const {stdout} = await promisify(execFile)('git', [
    'show',
    `${commit}:packages/tooling-configs/package.json`,
  ])
  const manifest: {dependencies: Versions} = JSON.parse(stdout)
  return manifest.dependencies
}

export {dependenciesAt, type Versions}
