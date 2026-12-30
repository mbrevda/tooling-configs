# @mbrevda/tooling-configs

Shared settings for [oxlint](https://oxc.rs/docs/guide/usage/linter) and [oxfmt](https://oxc.rs/docs/guide/usage/formatter). The package depends on exact versions of `oxlint`, `oxfmt`, and `tsrs`, the type-aware backend, so a project does not install them separately.

```sh
npm install --save-dev --save-exact @mbrevda/tooling-configs
```

## oxlint

`oxlint.config.ts` merges the configs that the project needs with its own settings:

```ts
import {base, mergeConfigs, node} from '@mbrevda/tooling-configs/oxlint'

export default mergeConfigs(base, node, {ignorePatterns: ['dist/**']})
```

| Config  | Contents                                                                                                 |
| ------- | -------------------------------------------------------------------------------------------------------- |
| `base`  | The rules for every project, with type-aware linting enabled                                             |
| `node`  | The `node` plugin and the `process` global                                                               |
| `react` | The `react` plugin, the filename rule for components, and the WebMCP form attributes as known properties |

`mergeConfigs` joins lists such as `overrides`, and a later rule replaces an earlier rule with the same name. The `extends` option is not a substitute, because oxlint 1.99 ignores the `env`, `globals`, and `ignorePatterns` of an extended config.

`base` also enforces a brace style through a plugin, which is exported separately as `@mbrevda/tooling-configs/braces`.

## oxfmt

`oxfmt.config.ts` exports the shared format:

```ts
export {default} from '@mbrevda/tooling-configs/oxfmt'
```

A project with its own settings spreads the shared format into its config:

```ts
import format from '@mbrevda/tooling-configs/oxfmt'

const config = {...format, ignorePatterns: ['dist/**']}

export default config
```

## Vite+

Vite+ bundles its own oxlint and oxfmt, and accepts the oxlint and oxfmt configs from this package in the `lint` and `fmt` fields of `vite.config.ts`.
