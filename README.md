# ui

A Svelte 5 component library, packaged with [`@sveltejs/package`](https://svelte.dev/docs/kit/packaging) and developed alongside Storybook.

## Getting started

Requires [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm storybook   # component workbench on http://localhost:6006
pnpm dev         # SvelteKit preview app
```

## Project layout

| Path          | Purpose                                                                |
| ------------- | ---------------------------------------------------------------------- |
| `src/lib`     | The library. Everything exported from `src/lib/index.ts` is published. |
| `src/routes`  | SvelteKit app for previewing the library. Not published.               |
| `src/stories` | Storybook stories.                                                     |
| `docs`        | Project documentation, including [conventions](docs/conventions.md).   |

Inside the repo, import library code through the `#lib` subpath alias (`#lib`, `#lib/*`) rather than relative paths.

## Scripts

| Command                | What it does                                                |
| ---------------------- | ----------------------------------------------------------- |
| `pnpm verify`          | Format, lint, type-check, and test. Must pass before merge. |
| `pnpm test`            | Run unit and component tests once (Vitest + Playwright).    |
| `pnpm test:unit`       | Run tests in watch mode.                                    |
| `pnpm check`           | Type-check with `svelte-check`.                             |
| `pnpm lint`            | Check formatting (Prettier) and lint (ESLint).              |
| `pnpm format`          | Apply Prettier formatting.                                  |
| `pnpm build`           | Build the preview app and package the library into `dist/`. |
| `pnpm build-storybook` | Build a static Storybook.                                   |

Component tests (`*.svelte.spec.ts`) run in a real browser through Playwright; plain `*.spec.ts` files run in Node.

## Contributing

Follow [docs/conventions.md](docs/conventions.md), and make sure `pnpm verify` passes before submitting changes.
