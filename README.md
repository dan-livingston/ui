# @dan-livingston/ui

A Svelte 5 component library, packaged with [`@sveltejs/package`](https://svelte.dev/docs/kit/packaging) and developed alongside Storybook.

## Getting started

Requires [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm exec playwright install chromium firefox webkit   # browsers for the component tests
pnpm storybook   # component workbench on http://localhost:6006
pnpm dev         # docs site on http://localhost:5173
```

## Using the library

The documentation site, at [dan-livingston.github.io/ui](https://dan-livingston.github.io/ui/), covers installing and using the components, their API, and theming.

- [Theming](https://dan-livingston.github.io/ui/theming): components read their colors, spacing and radii from `--ui-*` design tokens, which you override on `:root` or on a subtree. Dark mode follows the CSS `color-scheme` your app sets.
- [Browser support](https://dan-livingston.github.io/ui/browser-support): the library targets Baseline newly available, the current Chrome, Edge, Firefox and Safari.

## Project layout

| Path          | Purpose                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| `src/lib`     | The library. Everything exported from `src/lib/index.ts` is published.      |
| `src/routes`  | The docs site, deployed to GitHub Pages. Not published.                     |
| `src/site`    | The docs site's layout, templates and generators, which `src/routes` uses.  |
| `src/demos`   | Whole apps built from the components, which the docs site serves.           |
| `src/stories` | Storybook stories, mirroring the folders in `src/lib`.                      |
| `src/tests`   | Tests, mirroring the folders in `src/lib`.                                  |
| `docs`        | Project documentation, including [conventions](docs/conventions/README.md). |

Tests and stories import library code through the `#lib` subpath alias (`#lib`, `#lib/*`) rather than relative paths, and the docs site imports it by its published name, `@dan-livingston/ui`. Inside `src/lib`, use relative paths: neither alias exists in the published package.

## Scripts

| Command                | What it does                                                            |
| ---------------------- | ----------------------------------------------------------------------- |
| `pnpm verify`          | Format, lint, type-check, test and build. Must pass before merge.       |
| `pnpm test`            | Run unit, component, and story tests once.                              |
| `pnpm test:unit`       | Run tests in watch mode.                                                |
| `pnpm check`           | Type-check with `svelte-check`.                                         |
| `pnpm lint`            | Check formatting (Prettier) and lint (ESLint).                          |
| `pnpm format`          | Apply Prettier formatting.                                              |
| `pnpm build`           | Build the docs site into `build/` and package the library into `dist/`. |
| `pnpm build-storybook` | Build a static Storybook.                                               |

Component tests (`*.svelte.test.ts`) run in Chromium, Firefox and WebKit through Playwright; plain `*.test.ts` files run in Node. Every story also runs as a test, in a light and a dark color scheme: it must render, pass its `play` function, and pass the accessibility checks.

## Contributing

Follow the [conventions](docs/conventions/README.md), and make sure `pnpm verify` passes before submitting changes.
