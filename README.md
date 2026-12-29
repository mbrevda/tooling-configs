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

The settings are published to npm as `@mbrevda/oxc-config`, which is described in [its README](packages/oxc-config/README.md).

## Development

The repository uses Node 26 and npm workspaces.

```sh
npm install
npm run check
npm test
```

`npm run check` builds the package, then checks the format, the lint rules, and the types with the built config. `npm test` runs the unit tests, installs the packed package in a temporary project, and runs `renovate-config-validator` on both Renovate files.

Each push to a branch of this repository publishes a preview package to [pkg.pr.new](https://pkg.pr.new). When the branch has a pull request, the preview is linked there as a deployment.

## Releases

A push to `main` that changes `packages/oxc-config` outside its tests publishes a new version to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers), then makes the tag and the GitHub release. Renovate merges non-major Oxc updates when they are seven days old and CI passes, so a new minor or patch version of oxlint leads to a new version of this package without a manual step.

The package has the same major and minor version as oxlint. Its patch version is the oxlint patch version times 1000, plus the number of earlier releases for that oxlint version:

| Event                   | oxlint | `@mbrevda/oxc-config` |
| ----------------------- | ------ | --------------------- |
| Update to oxlint 1.99.0 | 1.99.0 | 1.99.0                |
| Change to a shared rule | 1.99.0 | 1.99.1                |
| Update to oxlint 1.99.1 | 1.99.1 | 1.99.1000             |

A failed release is retried by running the "Release" workflow manually.
