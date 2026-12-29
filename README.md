# Tooling configs

This repository holds the tooling configuration that the `mbrevda` projects share: a Renovate preset, and the oxlint and oxfmt settings.

## Renovate

The preset is `default.json`, and Renovate reads it directly from this repository:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["github>mbrevda/tooling-configs"]
}
```

Renovate waits until a new version is seven days old, as set by `minimumReleaseAge`, before it proposes the update. Security updates skip the wait. Non-major updates to development dependencies, all updates to GitHub Actions, and the weekly lockfile refresh are merged automatically. Every other update waits for a review. The refresh updates indirect dependencies to versions that are at least seven days old. Setting `"automerge": true` merges every update automatically, including major versions, and is meant for projects whose tests cover their behavior.

Automatic updates are merged directly from the Renovate branch into the default branch, and a pull request is opened only when a check fails or stays pending. CI must therefore run on pushes to `renovate/**` branches, because a workflow that runs only on `pull_request` never reports a result for them. A ruleset that requires pull requests must have the Renovate app on its bypass list.

## oxlint and oxfmt

The settings are in [`@mbrevda/oxc-config`](packages/oxc-config/README.md), a package that projects install from the Git tags of this repository.

## Development

The repository uses Node 26 and npm workspaces.

```sh
npm install
npm run check
npm test
```

`npm run check` builds the package, then checks the format, the lint rules, and the types with the built config. `npm test` runs the unit tests, installs the package from a Git tag in a temporary project, and runs `renovate-config-validator` on both Renovate files.

Each push to a branch of this repository publishes a preview package to [pkg.pr.new](https://pkg.pr.new). When the branch has a pull request, the preview is linked there as a deployment.

## Releases

A push to `main` that changes `packages/oxc-config` outside its tests releases a new version, which is a Git tag and a GitHub release. The tag holds the built package at its root, because npm installs a Git dependency from the root of a repository. The parent of the tagged commit is the commit on `main` that the package was built from.

Renovate merges non-major Oxc updates when they are seven days old and CI passes, so a new minor or patch version of oxlint leads to a new version of this package without a manual step.

The release notes list the commits since the previous release. When `oxlint`, `oxfmt`, or `tsrs` was updated, they also include the upstream release notes of each new version. Renovate copies the notes into the pull requests that it opens in other projects.

The package has the same major and minor version as oxlint. Its patch version is the oxlint patch version times 1000, plus the number of earlier releases for that oxlint version:

| Event                   | oxlint | `@mbrevda/oxc-config` |
| ----------------------- | ------ | --------------------- |
| Update to oxlint 1.99.0 | 1.99.0 | 1.99.0                |
| Change to a shared rule | 1.99.0 | 1.99.1                |
| Update to oxlint 1.99.1 | 1.99.1 | 1.99.1000             |

A failed release is retried by running the "Release" workflow manually.
