#!/usr/bin/env sh
# Runs the WebKit component tests in Microsoft's Playwright image, which is Ubuntu like CI. Playwright's
# WebKit build needs Ubuntu's library versions (ICU 74, libxml2.so.2), which other distributions lack,
# and its Windows build acts like Safari on macOS, so `pnpm test` leaves WebKit out on Windows.
# The image tag follows the installed Playwright, so its browsers match. Arguments go to vitest,
# e.g. a test file to run.
set -eu

root=$(cd "$(dirname "$0")/.." && pwd)
version=$(cd "$root" && node -p "require('playwright/package.json').version")
image="mcr.microsoft.com/playwright:v$version-noble"

case "$(uname -s)" in
MINGW* | MSYS* | CYGWIN*)
	# The Windows node_modules holds Windows builds of native packages such as rolldown, so the
	# container installs its own into a volume over it, with a second volume keeping pnpm's store
	# between runs. Git Bash would rewrite the container's paths as Windows ones.
	pnpm_version=$(pnpm --version)
	MSYS_NO_PATHCONV=1 exec docker run --rm --init --ipc host \
		--env HOME=/tmp --env CI --env NPM_CONFIG_UPDATE_NOTIFIER=false \
		--volume "$(cd "$root" && pwd -W):/work" \
		--volume ui-webkit-node-modules:/work/node_modules \
		--volume ui-webkit-pnpm-store:/tmp/pnpm-store \
		--workdir /work \
		"$image" \
		sh -c 'npx --yes "pnpm@$0" install --frozen-lockfile --store-dir /tmp/pnpm-store >/dev/null &&
			exec node_modules/.bin/vitest --run --project "client (webkit)" "$@"' \
		"$pnpm_version" "$@"
	;;
esac

exec docker run --rm --init --network host --ipc host \
	--user "$(id -u):$(id -g)" --env HOME=/tmp --env CI \
	--volume "$root:$root" --workdir "$root" \
	"$image" \
	node_modules/.bin/vitest --run --project 'client (webkit)' "$@"
