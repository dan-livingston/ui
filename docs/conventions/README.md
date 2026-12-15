# Conventions

The rules on this page apply to every change. Before working in one of these areas, read its file:

- [Components](components.md): writing or changing a component's logic, props, markup, or accessibility.
- [Styling](styling.md): writing CSS, or adding or changing design tokens.
- [Tests](testing.md): writing or changing tests.
- [Stories](stories.md): writing or changing stories.
- [Docs site](docs-site.md): writing or changing the docs site's pages, examples or tooling.

[`src/lib/combobox`](../../src/lib/combobox) is the reference component; its tests, stories and docs page follow every convention here.

A component counts as done only once it has a docs page: [`src/tests/tooling/docs-pages.test.ts`](../../src/tests/tooling/docs-pages.test.ts) fails for a component exported from `src/lib/index.ts` with no page, and for an export that no page's API reference shows.

## Breaking changes

The library is pre-1.0 and its author is its only consumer, so any change may break its API. When a better design needs a renamed or removed prop, export, type or token, or a reshaped component, make the change outright and update every caller, test, story and docs page in the same change, with no alias, deprecation or compatibility option left behind. Likewise, bring an older component up to a convention it predates whenever you touch it or notice the gap.

## Layout

Each component is a folder, mirrored in three places:

```
src/lib/combobox/Combobox.svelte              component
src/lib/combobox/combobox.ts                  DOM-free logic and public types
src/tests/combobox/combobox.test.ts           unit tests (Node)
src/tests/combobox/Combobox.svelte.test.ts    component tests (browser)
src/stories/combobox/Combobox.stories.svelte  stories
```

- Name components `PascalCase.svelte` and modules `kebab-case.ts`, in a folder named after the component in kebab-case.
- `src/lib/index.ts` is the public API. Anything it doesn't export is internal.
- A module that components share but the library doesn't export is a plain folder in `src/lib` too, mirrored in `src/tests` (`src/lib/popup`, used by the combobox).
- Tests and stories go in the mirrored folders under `src/tests` and `src/stories`: `svelte-package` publishes everything in `src/lib`. Shared test fixtures go in `src/tests/fixtures/`, and tests that check the whole repo rather than one component go in `src/tests/tooling/` (see [testing.md](testing.md)).

## Browser support

The library targets [Baseline newly available](https://web.dev/baseline): the current Chrome, Edge, Firefox and Safari, recorded as `browserslist` in `package.json`. Use any web platform feature in that set without a fallback; component tests run in Chromium, Firefox and WebKit to prove it.

A feature outside the set is allowed as a progressive enhancement, when the experience without it is acceptable. Limit its test to the engines that support it (`it.runIf(server.browser === 'chromium')`), with a comment saying why, as the popup's `position-visibility` test does.

A Baseline feature that one engine gets wrong is still used, not worked around. Skip only the affected tests in that engine (`it.skipIf(server.browser === 'firefox')`), with a comment linking the browser's bug, and state the exception in the area file, as the popup's right-to-left subtree tests and [styling.md](styling.md#direction) do.

Locale data that engines write differently isn't an engine bug. Where the same `Intl` call gives different text in different engines, or on the server and in the browser, normalize its output so they all agree, with a comment saying why, as TimeField pads the hour of a 24-hour clock, which Firefox writes `09:15` in `de` and Node `9:15`. Otherwise the server's text changes as the page hydrates.

Where an engine lacks behavior that accessibility depends on, the component supplies it itself, in every engine, with a comment naming the engine. WindowSplitter's panes take a tab stop while their content overflows, which Chrome and Firefox give any such scroller and Safari doesn't, so the keyboard can scroll them everywhere. The same goes for an engine bug that breaks keyboard access, rather than a feature's look or placement: WebKit's Tab skips an open popover when the click that focused its invoker landed on an element inside the invoker, so Sidebar moves Tab from its toggle into the drawer itself. Link the bug where one is filed. So does an engine gap that leaves a component's drawing of a native input's state out of step with the input, where the drawing tells the user where typing goes: WebKit places the caret for a press that focuses an input only after `focus`, firing no `selectionchange`, so OtpField reads the selection again once the press has placed it, or its ring would mark the wrong box.

An engine that follows its platform's own convention for a key, rather than getting a feature wrong, has no bug to link: skip the affected test there with a comment saying what the platform does instead, as WindowSplitter's Control+Home test does for WebKit, whose Safari scrolls to the top with Cmd+Up.

## Popups

Build every popup anchored to an element (listbox, menu, tooltip) with [`src/lib/popup`](../../src/lib/popup): spread `anchor` on the element it belongs to and `target(...)` on the popup. It opens in the top layer, so no ancestor clips it, and CSS anchor positioning places it, flipping when it doesn't fit. A modal popup, which `showModal()` already opens in the top layer, such as DatePicker's calendar dialog, spreads `placement(...)` in place of `target(...)`: the same position, without the popover. The component keeps its own look and its open state; a popup that lists items, such as a listbox or a menu, takes its panel and highlighted item from [`surface.css`](../../src/lib/popup/surface.css), with `data-ui-popup-surface` and `data-ui-highlighted`.

A top-layer surface pinned to the viewport rather than to an element, such as Toast's region, has nothing to anchor or flip, so it manages its own `popover` and places itself with `position: fixed`.

## Reuse

Before writing a helper, use what `src/lib`, `src/tests/fixtures` or a dependency already provides. When the same logic appears a second time, extract it. Logic means script code: a component's markup and styles may repeat another's, as Select's listbox repeats Combobox's, so each can change on its own. Extract them once a third component needs the same, as `surface.css` did when Menubar's menus joined the two listboxes, and [`icon-button.css`](../../src/lib/icon-button/icon-button.css), opted into with `data-ui-icon-button`, when Sidebar's close button joined Dialog's and Toast's. The close button's markup, the button and its one-path icon, stays in each component that has one, as Dialog, Toast, Sidebar and Popover do: only its click wiring differs, and what an extraction would share is one line of SVG. Where such a button sits inside a field, as SearchField's clear button, PasswordField's show button and DatePicker's trigger do, its placement at the field's inline end, and the end padding the input keeps for it, stay in each component too: `icon-button.css` leaves placement to the component, and each field sizes the room it keeps to its own button. It covers freestanding icon buttons only: a button that forms a segment of a control's own frame, such as NumberField's decrement and increment buttons, divided from the input by a border and rounded into the frame's corners, keeps its own scoped styles, since its overrides would replace most of what opting in brings. A small decorative icon, such as the one-path chevron in Combobox, Select, Disclosure and Accordion, doesn't count: each component places and animates it with its own scoped styles, which an extracted icon couldn't reach. The glue at a shared helper's call site may repeat too, such as the getters that pass a component's props into `createModal` in Dialog and AlertDialog: it's already the extraction, and no signature removes it, only moves it. So may a value-changing component's `commit`, which skips an unchanged value, writes its `$bindable` prop and calls `on<event>`: a helper could write the prop only through a getter and setter passed from the call site, as long as the three lines it would replace. The same goes for a `report` that does this for open state, as in Sidebar and Popover, and for a sortable component's `sortBy`, which writes the next sort and calls `onsortchange`, as in Table and Grid. So may a story's two-line `play` step that differs from another only in the element it queries, such as one that tabs to its component and expects focus (`focusButton`, `focusTab`, `focusThumb`), or one that submits an empty required field and expects it marked invalid (`submitEmpty`): a shared helper would just move the query to the call site. The same goes for one that tabs more than once to pass controls before its target, as Calendar's passes its month buttons: stories and tests run on different `userEvent` and `expect`, so it can't share `tabTo` from `src/tests/fixtures`. So may the script of two controls built on the same kind of native control, as Checkbox's repeats Switch's and TextArea's repeats TextField's: past `commit` and the glue around `fieldDescribedBy` and `restoreOnReset`, what's left is a `change` handler that calls `commit` and the reset restoring the value from mount, which a helper could reach only through the same getter and setter. So may the press handler that keeps Safari on macOS from moving focus out of an open popup when its button is pressed, as in MenuButton and Popover: it's one line reading the component's own `open`, and a helper would only move that read to the call site and its explanation away from it. So may the wiring that re-runs a roving tab stop's `sync` when the DOM changes, as in Toolbar and Grid: a `MutationObserver` over the subtree, whose attribute filter differs per caller and which Toolbar joins with a `ResizeObserver`, so a helper would share only the observer's setup. So may the `close` of a component that opens one menu of its own, such as ContextMenu's and MenuButton's: past the state it resets, it differs in where focus returns and what else hides, such as ContextMenu's point. So may a one-line read of a computed style, such as `direction` with a fallback for a missing element, as in Slider and WindowSplitter: a helper would only rename `getComputedStyle`. So may a form field's frame: the root that stacks label, control and messages, and the description and error paragraphs with their muted and danger colors, as in Checkbox, Combobox, Select and TextField. Each is two `<p>` elements and a few rules, which every field places in its own layout, so an extraction would save little and tie the layouts together. So may a modal dialog's frame: its surface (background, color, shadow, font), its `::backdrop` dimmed with `--ui-color-backdrop`, and the description paragraph in the muted color, as in Dialog, AlertDialog and Drawer. Each dialog sizes, borders and places itself its own way, centered and rounded or pinned flush to an edge, so an extraction would share a few declarations reading tokens and tie the layouts together. So may a heading's three declarations reading the heading tokens, as in Dialog, AlertDialog and Popover: the tokens are the shared part, and `expectHeadingTokens` in `src/tests/fixtures/tokens.ts` checks every heading uses them. So may a type alias that names the attributes of a component's primary element, such as `HTMLNavAttributes` in Breadcrumb and Pagination: it holds no behavior, and the API reference shows the name from the component's own module.

The rule to extract markup and styles at a third copy covers components in `src/lib`, which ship. A story's snippet and styles, such as the shortcut snippet in the menu stories, may repeat however many times: each takes its own component's item type, and stories change on their own.

Three exceptions, each written out on purpose:

- Docs examples repeat their data and styles, so each one works when a reader copies it.
- A test fixture may repeat a docs example's script, as `CheckboxGroupFixture.svelte` repeats Checkbox's Mixed example, so the example can be reworded for readers without breaking a component's tests.
- The inline script in `src/app.html` repeats `src/site/color-scheme.ts`, because it must run before the page loads anything. `src/tests/site/ThemeToggle.svelte.test.ts` runs it, which keeps the two in step.

## Imports

- Inside `src/lib`, use relative paths with a `.js` extension (`./combobox.js`). The `#lib` alias exists only in this repo, not in the published package.
- In tests and stories, import through `#lib`. Prefer the public entry; reach for a deep path (`#lib/combobox/combobox.js`) only to test internals. Keep the `.js` extension: TypeScript can't resolve `#lib/*` without it.
- In the docs site, import the library by its published name, `@dan-livingston/ui`, as an app would. Examples import the package entry only, no subpaths: components load their own stylesheet (see [docs-site.md](docs-site.md#examples)).

## Types passed to components

ESLint's type-aware rules see anything exported from a `.svelte` file as `any`, so a callback or snippet parameter passed to a component from a test or story can fail the `no-unsafe-*` rules. Where one does, annotate it with a type from the component's `.ts` module:

```ts
const startsWith: ComboboxFilter = (option, query) => option.label.startsWith(query);
```

```svelte
{#snippet option(fruit: ComboboxOption)}
```

## Comments

Use comments sparingly. Prefer clear names and small, well-structured code over explaining code with comments.

Write a comment only when the code cannot say it itself, for example:

- why a non-obvious decision was made
- a workaround, with a link to the issue it works around
- a constraint or invariant that isn't visible from the code

Don't write comments that restate what the code does, narrate changes, or leave commented-out code behind.
