import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {mkdtemp, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {after, before, describe, test} from 'node:test'
import {promisify} from 'node:util'

const source = path.resolve(import.meta.dirname, '..')

const files = {
  'example.ts': `const chosen: string = process.argv[2] ?? "none";
if (chosen === "a") console.log("a");
else console.log(null);

async function wait(): Promise<void> {
  await Promise.resolve();
}
wait();

export {chosen};
`,
  'oxfmt.config.ts': `export {default} from '@mbrevda/tooling-configs/oxfmt'
`,
  'oxlint.config.ts': `import {base, mergeConfigs, node} from '@mbrevda/tooling-configs/oxlint'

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

// The published package can fail where the workspace does not: a file can be
// missing from the tarball, and Node refuses TypeScript files in node_modules.
describe('a project that installs the packed package', () => {
  let project = ''

  before(async () => {
    project = await mkdtemp(path.join(tmpdir(), 'tooling-configs-'))
    await Promise.all(
      Object.entries(files).map(async ([name, content]) => {
        await writeFile(path.join(project, name), content)
      }),
    )
    const packed = await execute(
      'npm',
      ['pack', '--silent', '--pack-destination', project],
      {cwd: source},
    )
    await execute(
      'npm',
      [
        'install',
        '--no-audit',
        '--no-fund',
        '--prefer-offline',
        `./${packed.stdout.trim()}`,
      ],
      {cwd: project},
    )
  })

  after(async () => {
    await rm(project, {force: true, recursive: true})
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
