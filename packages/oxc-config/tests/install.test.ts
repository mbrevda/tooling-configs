import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {after, before, describe, test} from 'node:test'
import {promisify} from 'node:util'

const root = path.resolve(import.meta.dirname, '../../..')

const files = {
  // The setting that npm 12 needs before it installs a Git dependency.
  '.npmrc': 'allow-git=root\n',
  'example.ts': `const chosen: string = process.argv[2] ?? "none";
if (chosen === "a") console.log("a");
else console.log(null);

async function wait(): Promise<void> {
  await Promise.resolve();
}
wait();

export {chosen};
`,
  'oxfmt.config.ts': `export {default} from '@mbrevda/oxc-config/oxfmt'
`,
  'oxlint.config.ts': `import {base, mergeConfigs, node} from '@mbrevda/oxc-config/oxlint'

export default mergeConfigs(base, node)
`,
  'package.json': '{"name": "example", "private": true, "type": "module"}\n',
  'tsconfig.json': `{
  "compilerOptions": {
    "module": "nodenext",
    "noEmit": true,
    "strict": true,
    "types": []
  }
}
`,
}

type Result = {code: number; stderr: string; stdout: string}

const execute = promisify(execFile)

/** Runs a command of the installed package. A finding is not an exception. */
async function run(cwd: string, ...args: string[]): Promise<Result> {
  try {
    const output = await execute('npx', ['--no-install', ...args], {cwd})
    return {...output, code: 0}
  } catch (err) {
    return err as Result
  }
}

// The released package can fail where the workspace does not: a file can be
// missing from the tag, and Node refuses TypeScript files in node_modules.
describe('a project that installs the package from its Git tag', () => {
  let project = ''

  before(async () => {
    project = await mkdtemp(path.join(tmpdir(), 'oxc-config-'))
    await Promise.all(
      Object.entries(files).map(async ([name, content]) => {
        await writeFile(path.join(project, name), content)
      }),
    )
    const repository = path.join(project, 'repository.git')
    const env = {
      ...process.env,
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_AUTHOR_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_DIR: repository,
    }
    await execute('git', ['init', '--quiet', '--bare', repository])
    const tree = await execute('git', ['write-tree'], {env})
    const commit = await execute(
      'git',
      ['commit-tree', tree.stdout.trim(), '-m', 'source'],
      {env},
    )
    await execute('git', ['update-ref', 'HEAD', commit.stdout.trim()], {env})
    await execute('dev/tagPackage.sh', ['1.2.3'], {cwd: root, env})
    await execute(
      'npm',
      [
        'install',
        '--no-audit',
        '--no-fund',
        '--prefer-offline',
        `git+file://${repository}#v1.2.3`,
      ],
      {cwd: project},
    )
  })

  after(async () => {
    await rm(project, {force: true, recursive: true})
  })

  test('the package has the version of the tag', async () => {
    const manifest: {scripts?: object; version: string} = JSON.parse(
      await readFile(
        path.join(project, 'node_modules/@mbrevda/oxc-config/package.json'),
        'utf8',
      ),
    )
    assert.equal(manifest.version, '1.2.3')
    assert.equal(manifest.scripts, undefined)
  })

  test('oxlint applies the shared, type-aware and brace rules', async () => {
    const {stdout} = await run(project, 'oxlint', '--format=json', 'example.ts')
    const {diagnostics}: {diagnostics: {code: string}[]} = JSON.parse(stdout)
    const codes = new Set(diagnostics.map(({code}) => code))
    assert.ok(codes.has('braces(chain-requires-braces)'), stdout)
    assert.ok(codes.has('typescript(no-floating-promises)'), stdout)
    assert.ok(!codes.has('unicorn(no-null)'), stdout)
  })

  test('oxfmt accepts the shared format', async () => {
    const {code, stderr} = await run(
      project,
      'oxfmt',
      '--check',
      'oxlint.config.ts',
    )
    assert.equal(code, 0, stderr)
  })
})
