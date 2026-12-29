#!/usr/bin/env bash
# Tags a commit that holds the built @mbrevda/oxc-config package at its root,
# because npm installs a Git dependency from the root of a repository. The parent
# of that commit is HEAD, which the package is built from.
set -euo pipefail

version=$1
parent=$(git rev-parse HEAD)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/package"

npm run --silent build
npm pack --silent --workspace packages/oxc-config --pack-destination "$work" >/dev/null
tar -xzf "$work"/*.tgz -C "$work/package" --strip-components=1

# The scripts are removed, because npm would run `build` again on each install.
(cd "$work/package" && npm pkg set "version=$version" && npm pkg delete scripts)

export GIT_INDEX_FILE="$work/index"
git --work-tree="$work/package" add --all --force -- "$work/package"
tree=$(git write-tree)
commit=$(git commit-tree "$tree" -p "$parent" -m "release: v$version")
git update-ref "refs/tags/v$version" "$commit" ""
