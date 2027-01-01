# Tooling configs

This repository holds the tooling configuration that the `mbrevda` projects share: Renovate presets, and the oxlint and oxfmt settings.

## Renovate

The preset is `default.json`, and Renovate reads it directly from this repository:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["github>mbrevda/tooling-configs"]
}
```

Renovate proposes a new version once it is seven days old, as set by `minimumReleaseAge`. Security updates and the `mbrevda` packages are exempt and are proposed immediately.

Non-major updates to production and development dependencies, all updates to GitHub Actions, and the weekly lockfile refresh are merged automatically, and every other update needs a review. Every npm update from a version below 1.0 or from or to a prerelease counts as major, because it can contain breaking changes. The refresh updates indirect dependencies, also to versions that are at least seven days old.

Packages from the same source repository are updated together when Renovate has a group for that repository, such as Storybook or Vite+. The remaining non-major updates to development dependencies share one branch.

Setting `"automerge": true` merges every update automatically, including major versions, and is meant for projects whose tests cover their behavior.

Renovate updates a version in a workflow or a shell script when a `# renovate:` comment on the line before it names the source. The version must have no leading `v`, and the variable name must end in `_VERSION`:

```sh
# renovate: datasource=github-releases depName=vale-cli/vale
VALE_VERSION=3.32.0
```

Automatic updates are merged directly from the Renovate branch into the default branch, and a pull request is opened only when a check fails or stays pending. CI must therefore run on pushes to `renovate/**` branches, because a workflow that runs only on `pull_request` never reports a result for them. A ruleset that requires pull requests must have the Renovate app on its bypass list.

### Pullfrog

A repository that uses [Pullfrog](https://pullfrog.com) also extends `pullfrog.json`, which keeps Renovate from updating the generated `.github/workflows/pullfrog.yml`:

```json
{
  "extends": [
    "github>mbrevda/tooling-configs",
    "github>mbrevda/tooling-configs:pullfrog"
  ]
}
```

## oxlint and oxfmt

The shared settings are published to npm as [`@mbrevda/tooling-configs`](packages/tooling-configs/README.md).

## Development

The repository uses Node 26 and npm workspaces.

```sh
npm install
npm run check
npm test
```

`npm run check` builds the package, then checks the format, the lint rules, and the types with the built config. `npm test` runs the unit tests, installs the packed package in a temporary project, and runs `renovate-config-validator` on the Renovate files.

Each push to a branch of this repository other than `main` publishes a preview package to [pkg.pr.new](https://pkg.pr.new). When the branch has a pull request, the preview is linked there as a deployment.

## Releases

A push to `main` that changes `packages/tooling-configs` outside its tests publishes a new version to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers), then creates a Git tag and a GitHub release.

Renovate updates `oxlint`, `oxfmt`, and `tsrs` together, once a week on Tuesday, and merges non-major updates when CI passes. Apart from security updates, the Oxc updates lead to at most one release a week, and non-major ones need no manual step.

Each release raises the version once, by its largest change. An update to `oxlint`, `oxfmt`, or `tsrs` counts as major, minor, or patch by the part of its version that changed. A commit to the package counts by its type:

| Commit                                | Change |
| ------------------------------------- | ------ |
| `feat!:` or a `BREAKING CHANGE:` line | Major  |
| `feat:`                               | Minor  |
| Every other type                      | Patch  |

The release notes list the commits since the previous release. When `oxlint`, `oxfmt`, or `tsrs` was updated, they also include the upstream release notes of each new version. Renovate copies the notes into the pull requests that it opens in other projects.

A failed release is retried by running the "Release" workflow manually.
