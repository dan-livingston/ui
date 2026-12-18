# Demos

A demo is a whole app built from the library's components, such as the [issue tracker](../../src/demos/issue-tracker). It shows readers the components working together, and it finds the gaps between them that one component's examples never reach: layout, focus moving between parts, overlays over overlays, theming and direction across a whole screen.

```
src/demos/issue-tracker/                               the app: components, logic, fixtures, store
src/routes/(demos)/demos/issue-tracker/app/+page.svelte  the full-screen route that renders it
src/routes/(docs)/demos/issue-tracker/+page.md          its page in the docs
src/tests/demos/issue-tracker/                          its tests
```

## Routes

- The app's route lives in the `(demos)` group, which has no layout, so the app owns the whole screen and its own landmarks. The route stays thin: it resolves the app's path, reads the URL, and passes the app a way to navigate.
- Each demo has a docs page in the `Demos` section, which says what the app does, lists the components it uses with links to their pages, links to the app and its source, and lists the gaps it found, each linking its `demo-gap` issue. No screenshot: nothing would catch it going stale.
- Links between a demo and the docs take `data-sveltekit-reload`: a page load, not client navigation, since the docs' styles and the app's don't apply to each other's pages.

## Code

- Import the library as `@dan-livingston/ui` only, as an app does, so a reader can copy the code. ESLint enforces it in `src/demos`.
- Style color, space, radius and borders with `--ui-*` tokens, as the site does ([docs-site.md](docs-site.md#site-chrome)).
- A demo may have its own components for what's specific to the app, such as an issue's details. Something any app would need, such as a table header with a control in it, is a gap, not a demo component.
- Put DOM-free logic (parsing the URL, filtering, sorting) in a `.ts` module, tested in Node.

## Gaps

When a demo needs something no component offers, file an issue labeled `demo-gap` naming the component and what the demo had to do instead, and build the demo with what exists. Fix the gap in the component, then simplify the demo in the same change.

## State

- Keep the data in memory, in a store class with `$state` fields that the app creates and passes down through `createContext`, so each app, and each test, has its own. A reload starts over.
- Write fixtures by hand, with timestamps set against a fixed `now` that the app also uses for new data, so relative times read the same on every visit and in every test.
- Put everything the view shows that a link could point to (filters, sort, page, the open item) in the URL's query, but not a view inside the open item, such as its tab, so links, reloads and the back button keep it. Typing into a search field replaces the history entry rather than adding one. A prerendered route has no query on the server, so the app reads it once mounted.

## Controls

Every demo has a theme choice (system, light, dark) through the library's `createColorScheme`, which saves the choice where the site's theme toggle does, so the two follow each other, and a right-to-left switch that sets `dir` on the root element (Firefox misplaces popups whose direction differs from the page's, see [styling.md](styling.md#direction)).

## Tests

- The demo's route renders in [`routes.svelte.test.ts`](../../src/tests/site/routes.svelte.test.ts) with no axe violations, in light and dark schemes.
- `src/tests/demos/<demo>/App.svelte.test.ts` walks the app's flows as a user would, on wide and narrow screens, and runs axe again with each dialog, drawer (the sidebar's included), menu and pane open, since the route test sees only the first render.
- Exception: in Firefox, the issue tracker's page crashes when its alert dialog or labels list closes after axe has run over it, so those two checks skip Firefox. Neither the AlertDialog alone nor the app's other dialogs reproduce it, and no Firefox bug is filed yet.
