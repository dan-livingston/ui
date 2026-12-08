# ui

A Svelte 5 component library, packaged with [`@sveltejs/package`](https://svelte.dev/docs/kit/packaging) and developed alongside Storybook.

## Getting started

Requires [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm exec playwright install chromium firefox webkit   # browsers for the component tests
pnpm storybook   # component workbench on http://localhost:6006
pnpm dev         # SvelteKit preview app
```

## Browser support

The library targets [Baseline newly available](https://web.dev/baseline): the current versions of Chrome, Edge, Firefox and Safari. Popups use the Popover API and CSS anchor positioning, which older browsers lack.

## Theming

Components load their design tokens themselves; the stylesheet is also exported as `ui/tokens.css`. Override any `--ui-*` token on `:root`, or on an element to theme its subtree.

Components are light until the app opts in to dark mode with the CSS `color-scheme` property, which also darkens native parts such as scrollbars:

```css
:root {
	color-scheme: light dark; /* follow the OS; `dark` forces it */
}
```

`color-scheme: dark` on an element forces dark on just that subtree; give it a dark background too, such as `var(--ui-color-bg)`, since labels sit on whatever is behind them.

Color tokens hold both values in `light-dark()`, so give an override both too:

```css
:root {
	--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
}
```

## Project layout

| Path          | Purpose                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| `src/lib`     | The library. Everything exported from `src/lib/index.ts` is published.      |
| `src/routes`  | SvelteKit app for previewing the library. Not published.                    |
| `src/stories` | Storybook stories, mirroring the folders in `src/lib`.                      |
| `src/tests`   | Tests, mirroring the folders in `src/lib`.                                  |
| `docs`        | Project documentation, including [conventions](docs/conventions/README.md). |

Outside `src/lib`, import library code through the `#lib` subpath alias (`#lib`, `#lib/*`) rather than relative paths. Inside `src/lib`, use relative paths: the alias doesn't exist in the published package.

## Scripts

| Command                | What it does                                                |
| ---------------------- | ----------------------------------------------------------- |
| `pnpm verify`          | Format, lint, type-check, and test. Must pass before merge. |
| `pnpm test`            | Run unit, component, and story tests once.                  |
| `pnpm test:unit`       | Run tests in watch mode.                                    |
| `pnpm check`           | Type-check with `svelte-check`.                             |
| `pnpm lint`            | Check formatting (Prettier) and lint (ESLint).              |
| `pnpm format`          | Apply Prettier formatting.                                  |
| `pnpm build`           | Build the preview app and package the library into `dist/`. |
| `pnpm build-storybook` | Build a static Storybook.                                   |

Component tests (`*.svelte.test.ts`) run in Chromium, Firefox and WebKit through Playwright; plain `*.test.ts` files run in Node. Every story also runs as a test, in a light and a dark color scheme: it must render, pass its `play` function, and pass the accessibility checks.

## Contributing

Follow the [conventions](docs/conventions/README.md), and make sure `pnpm verify` passes before submitting changes.
