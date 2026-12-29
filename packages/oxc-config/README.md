# @mbrevda/oxc-config

Shared settings for [oxlint](https://oxc.rs/docs/guide/usage/linter) and [oxfmt](https://oxc.rs/docs/guide/usage/formatter). The package depends on exact versions of `oxlint`, `oxfmt`, and `tsrs`, the type-aware backend, so a project does not install them separately.

The versions are listed on the [releases page](https://github.com/mbrevda/tooling-configs/releases), and each one is installed from its Git tag:

```sh
npm install --save-dev github:mbrevda/tooling-configs#v1.99.0
```

npm 12 refuses Git dependencies by default. This line in the `.npmrc` of the project allows the ones that its own `package.json` lists:

```ini
allow-git=root
```

Renovate finds new versions from the tags.

## oxlint

`oxlint.config.ts` merges the configs that the project needs with its own settings:

```ts
import {base, mergeConfigs, node} from '@mbrevda/oxc-config/oxlint'

export default mergeConfigs(base, node, {ignorePatterns: ['dist/**']})
```

| Config  | Contents                                                     |
| ------- | ------------------------------------------------------------ |
| `base`  | The rules for every project, with type-aware linting enabled |
| `node`  | The `node` plugin and the `process` global                   |
| `react` | The `react` plugin and the filename rule for components      |

`mergeConfigs` joins lists such as `overrides`, and a later rule replaces an earlier rule with the same name. The `extends` option is not a substitute, because oxlint 1.99 ignores the `env`, `globals`, and `ignorePatterns` of an extended config.

`base` also enforces a brace style through a plugin, which is exported separately as `@mbrevda/oxc-config/braces`.

## oxfmt

`oxfmt.config.ts` exports the shared format:

```ts
export {default} from '@mbrevda/oxc-config/oxfmt'
```

A project with its own settings spreads the shared format into its config:

```ts
import config from '@mbrevda/oxc-config/oxfmt'

export default {...config, ignorePatterns: ['dist/**']}
```

## Vite+

Vite+ bundles its own oxlint and oxfmt, and accepts the oxlint and oxfmt configs from this package in the `lint` and `fmt` fields of `vite.config.ts`.
