# AGENTS.md

Before submitting work, `pnpm run verify` must pass. Off Ubuntu, Playwright's WebKit can't run on the host, so run the WebKit tests through Docker with `pnpm run test:webkit`: on Windows `verify` leaves them out, and on another Linux they fail to launch and stop `verify` before the build, so run `pnpm run build` after it. See [testing.md](docs/conventions/testing.md), which also covers the faster runs for iterating (`test:fast`, `test:related`).

Before writing or changing code, read [docs/conventions/README.md](docs/conventions/README.md) and the area files it points to.

Write each commit message as one line: a subject only, with no body and no trailers such as `Co-Authored-By`.
