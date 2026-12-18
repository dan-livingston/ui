# Conventions

The rules on this page apply to every change. Before working in one of these areas, read its file:

- [Components](components.md): writing or changing a component's logic, props, markup, or accessibility.
- [Styling](styling.md): writing CSS, or adding or changing design tokens.
- [Tests](testing.md): writing or changing tests.
- [Stories](stories.md): writing or changing stories.
- [Docs site](docs-site.md): writing or changing the docs site's pages, examples or tooling.
- [Demos](demos.md): writing or changing a demo app.

[`src/lib/combobox`](../../src/lib/combobox) is the reference component; its tests, stories and docs page follow every convention here.

A component counts as done only once it has a docs page: [`src/tests/tooling/docs-pages.test.ts`](../../src/tests/tooling/docs-pages.test.ts) fails for an export of `src/lib/index.ts` with no page, and for an export that no page's API reference shows.

When a review settles a question, record the answer as a "why" comment at the code it decides. Change these files only when the answer is a rule for more than one component, and then state it as a general principle with at most one example, or fold it into an existing one, rather than adding another precedent.

## Breaking changes

The library is pre-1.0 and its author is its only consumer, so any change may break its API. When a better design renames or removes a prop, export, type or token, or reshapes a component, make the change outright and update every caller, test, story and docs page in the same change, leaving no alias, deprecation or compatibility option. Bring an older component up to a convention it predates whenever you touch it or notice the gap.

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
- A module that components share but the library doesn't export is a plain folder in `src/lib` too, mirrored in `src/tests` (`src/lib/popup`).
- Tests and stories go in the mirrored folders under `src/tests` and `src/stories`: `svelte-package` publishes everything in `src/lib`. Shared test fixtures go in `src/tests/fixtures/`, and tests that check the whole repo rather than one component go in `src/tests/tooling/` (see [testing.md](testing.md)).

## Browser support

The library targets [Baseline newly available](https://web.dev/baseline): the current Chrome, Edge, Firefox and Safari, recorded as `browserslist` in `package.json`. Use any feature in that set without a fallback; component tests run in Chromium, Firefox and WebKit to prove it. Where engines differ:

- **Feature outside Baseline**: allowed as a progressive enhancement when the experience without it is acceptable. Limit its test to the engines that support it (`it.runIf(server.browser === 'chromium')`) with a comment saying why, as the popup's `position-visibility` test does.
- **Baseline feature one engine gets wrong**: use it anyway, with no workaround. Skip only the affected tests in that engine (`it.skipIf(server.browser === 'firefox')`) with a comment linking the browser's bug, and state the exception in the area file, as [styling.md](styling.md#direction) does.
- **Engine lacks behavior that accessibility depends on, or has a bug that breaks keyboard access**: the component supplies the behavior itself, in every engine, with a comment naming the engine and linking the bug where one is filed. WindowSplitter's panes take a tab stop while their content overflows, which Safari, unlike Chrome and Firefox, doesn't give a scroller.
- **Engine follows its platform's convention for a key**: there is no bug to link. Skip the affected test there with a comment saying what the platform does instead, as WindowSplitter's Control+Home test does for WebKit.
- **`Intl` output differs** between engines, or between the server and the browser: that's locale data, not a bug. Normalize the output so all agree, with a comment saying why, or the server's text changes as the page hydrates. TimeField pads the hour of a 24-hour clock, which Firefox writes `09:15` in `de` and Node `9:15`.

## Popups

Build every popup anchored to an element (listbox, menu, tooltip) with [`src/lib/popup`](../../src/lib/popup): spread `anchor` on the element it belongs to and `target(...)` on the popup. It opens in the top layer, so no ancestor clips it, and CSS anchor positioning places it, flipping when it doesn't fit. The component keeps its own look and open state.

- A modal popup, which `showModal()` already puts in the top layer, spreads `placement(...)` in place of `target(...)`: the same position without the popover. DatePicker's calendar dialog does this.
- A popup that lists items with a highlight the keyboard or pointer moves, such as a listbox or menu, takes its panel and highlighted item from [`surface.css`](../../src/lib/popup/surface.css) with `data-ui-popup-surface` and `data-ui-highlighted`. Every listbox's options, popup or not, take their padding, corners and disabled look from the same file with `data-ui-option`.
- A top-layer surface pinned to the viewport rather than an element, such as Toast's region, has nothing to anchor or flip: it manages its own `popover` and places itself with `position: fixed`.

## Reuse

Before writing a helper, use what `src/lib`, `src/tests/fixtures` or a dependency already provides.

- Extract script logic when it appears a second time.
- A component's markup and styles may repeat another's, so each can change on its own, as Select's listbox repeats Combobox's. Extract them once a third component in `src/lib` needs the same, as `surface.css` was when Menubar's menus joined the two listboxes.
- [`icon-button.css`](../../src/lib/icon-button/icon-button.css), opted into with `data-ui-icon-button`, styles freestanding icon buttons and leaves their placement, and any room a field keeps for one, to the component. A button that forms a segment of a control's frame, such as NumberField's increment and decrement buttons, keeps its own scoped styles.
- [`visually-hidden.css`](../../src/lib/visually-hidden/visually-hidden.css), opted into with `data-ui-visually-hidden`, hides text from sight but not from assistive technology, such as Checkbox's hidden label. The component gives an element around it a position, so it scrolls with the component.
- [`field.css`](../../src/lib/forms/field.css) lays out a form field's root, opted into with `data-ui-field`, and draws the frame (border, padding, focus ring, disabled and invalid looks) of the element opted in with `data-ui-field-input`. The component keeps any padding it changes for an icon or button inside the frame. A frame drawn around several elements, such as NumberField's input and buttons, stays in the component's scoped styles.

A repeat may stay, past either threshold, when extracting it would only move code to the call site, when a helper would share only a line or two of setup, or when the copies are meant to diverge:

- **Script that reads or writes a component's own state**, such as a value-changing component's `commit`, which skips an unchanged value, writes its `$bindable` prop and calls `on<event>`. A helper could reach that state only through a getter and setter passed from the call site, as long as the lines it replaces. The glue at a shared helper's call site, such as the getters that pass props into `createModal`, is likewise already the extraction.
- **Script that differs past a shared start**, such as ContextMenu's and MenuButton's `close`, which return focus to different places, and ContextMenu's also hides its point.
- **A line or two wrapping a platform call**, such as reading `getComputedStyle(ref).direction` in Slider and WindowSplitter, or the `MutationObserver` that re-runs a roving tab stop's `sync` in Toolbar and Grid, whose attribute filters differ: a helper would only rename the call or share its setup.
- **Small markup and styles (a few elements or declarations) that each component places, sizes or animates in its own layout**, such as a close button, a decorative chevron, a form field's description and error paragraphs, or a modal dialog's surface and backdrop. An extraction would share a few declarations and tie the layouts together. Where the shared part is design tokens, the tokens are the extraction: `expectHeadingTokens` in `src/tests/fixtures/tokens.ts` checks every heading reads the heading tokens. Where it's a drawing every copy must match, a shared test helper holds it: `expectTextSizedIcon` in `src/tests/fixtures/svg.ts` checks the size, alignment and stroke of every chevron drawn to its text's cap height, which each component places, and turns or not, in its own way.
- **A type alias naming the attributes of a component's primary element**, such as `HTMLNavAttributes`: it holds no behavior, and the API reference shows the name from the component's own module.

Outside `src/lib`, repeats follow their own rules:

- Stories' snippets and styles may repeat however many times: stories change on their own. So may a `play` step of a line or two that differs only in the element it queries (such as `focusTab`) across story files: a helper would just move the query to the call site. A story can't share `tabTo` from `src/tests/fixtures`, because stories and tests run on different `userEvent` and `expect`.
- Docs examples repeat their data and styles, so each one works when a reader copies it.
- A test fixture may repeat a docs example's script, as `CheckboxGroupFixture.svelte` repeats Checkbox's Mixed example, so the example can be reworded for readers without breaking a component's tests.

## Imports

- Inside `src/lib`, use relative paths with a `.js` extension (`./combobox.js`). The `#lib` alias exists only in this repo, not in the published package.
- In tests and stories, import through `#lib`. Prefer the public entry; reach for a deep path (`#lib/combobox/combobox.js`) only to test internals, or in a fixture to reuse a library helper rather than rewrite it (`addDays` in `calendar-dates.ts`). Keep the `.js` extension: TypeScript can't resolve `#lib/*` without it.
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

Prefer clear names and small, well-structured code to comments. Write a comment only when the code cannot say it itself:

- why a non-obvious decision was made
- a workaround, with a link to the issue it works around where one is filed
- a constraint or invariant that isn't visible from the code

Don't restate what the code does, narrate changes, or leave commented-out code.
