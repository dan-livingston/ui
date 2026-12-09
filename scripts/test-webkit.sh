#!/usr/bin/env sh
# Runs the WebKit component tests in Microsoft's Playwright image, which is Ubuntu like CI. Playwright's
# WebKit build needs Ubuntu's library versions (ICU 74, libxml2.so.2), which other distributions lack.
# The image tag follows the installed Playwright, so its browsers match. Arguments go to vitest,
# e.g. a test file to run.
set -eu

root=$(cd "$(dirname "$0")/.." && pwd)
version=$(cd "$root" && node -p "require('playwright/package.json').version")

exec docker run --rm --init --network host --ipc host \
	--user "$(id -u):$(id -g)" --env HOME=/tmp --env CI \
	--volume "$root:$root" --workdir "$root" \
	"mcr.microsoft.com/playwright:v$version-noble" \
	node_modules/.bin/vitest --run --project 'client (webkit)' "$@"
