# Tests

`*.svelte.test.ts` files run in Chromium, Firefox and WebKit through `vitest-browser-svelte`; plain `*.test.ts` files run in Node. Stories run as tests too, in a light color scheme, with a forced-dark story for each component (see [stories.md](stories.md)). Tests that check a convention or tooling config across the repo go in `src/tests/tooling/`.

Playwright's WebKit needs Ubuntu's library versions, and its Windows build acts like Safari on macOS (a click doesn't focus a button, Tab skips links), so `pnpm test` leaves WebKit out on Windows. There, and on a Linux other than Ubuntu, where WebKit fails to launch, run `pnpm run test:webkit`: it runs the WebKit tests in Playwright's Ubuntu image through Docker and takes `vitest`'s arguments.

While iterating, run only the tests your change can affect, in Chromium and Node: `pnpm run test:fast` runs those that import a file with uncommitted changes, and `pnpm run test:related <files>` those that import the files named. A change to `package.json` or `vite.config.ts` runs them all. Firefox and WebKit catch engine differences, so `pnpm run verify` and CI still run every engine before work is submitted.

Vitest runs half as many workers as the machine has cores. Where that still overloads it and tests time out, set fewer in an untracked `.env` (`VITEST_MAX_WORKERS=4`), which `vite.config.ts` reads.

- Name each test after a behavior ("reverts unfinished text on blur").
- Fix every bug with a test that reproduces it.

## Queries and assertions

- Query by role, adding the accessible name when the role matches more than one element (`getByRole('combobox', { name: 'Fruit' })`). Query non-interactive text with no accessible name (a description, an error) with `getByText`, and an interactive element with no ARIA role (`<summary>`, `<video controls>`) by its label or text.
- Reach elements with no role from a role-queried locator (`input.element().closest(…)`), not `document.querySelector`. A component whose root has no role, name or text of its own to query, such as Kbd, is reached from the render's `container` (`container.querySelector(':scope > kbd')`). To check that exactly one element carries an ARIA state, sweep the root for the attribute (`nav.element().querySelectorAll('[aria-current]')`): a role query misses an element with no role.
- Assert what users and assistive technology perceive: text, `value`, focus, ARIA state, and for theming the computed style that shows a token override took effect. When a test checks where an attribute or ref lands, assert the attribute or ref itself.
- Where a contract lives in markup no role query can see, assert the markup, so a refactor that breaks it fails:
  - `type="button"`, which keeps a button from submitting a form; where another role sits on a `<button>` (Menubar's items), also that it is a button, since `type` means nothing on any other element.
  - A native element's implicit state, such as a `<textarea>` being multi-line without `aria-multiline`.
  - Structure the APG pattern prescribes, such as Breadcrumb's `<ol>` with separators inside its list items.
  - An `aria-hidden` icon that is a state's only visual cue: beside the ARIA state, assert its `innerHTML` changes and, for an added stroke, that the strokes' `getTotalLength()` total grows (PasswordField's eye). Where CSS shows and hides the icon instead (a listbox's check mark), assert its computed `visibility`.
- Assert visual behavior (placement, size, clipping, a consumer style winning) on screen: bounding rects, `isOnTop` from `src/tests/fixtures/on-top.ts` (`isOnTopWithin` where the point lands on content inside the element), a direct `elementFromPoint` where the hit belongs to another element than the point's (a click through SearchField's icon onto its input), or the computed style. Where the browser behavior can't be produced (a touch drag panning the page), assert the style that causes it (`touch-action: none`).
- To prove a component leaves a key to the browser, assert what the browser does, such as scrolling. Fall back to asserting `event.defaultPrevented` is `false` only where a test can't observe that effect in every engine (Alt+Left going back; Alt+Down, which scrolls only in Chromium), through `keyDefaultAllowed` from `src/tests/fixtures/key-default.ts`.
- For a look in forced colors mode, call `forceColors()` from `src/tests/fixtures/system-colors.ts` (it resets when the test ends) and assert computed colors against the system colors they should resolve to. WebKit's emulation matches `@media (forced-colors: active)` but never replaces author colors, so test a color restated inside that query in every engine, and a color left for the browser to force (Sidebar's drawer edge in `--ui-color-border`) with WebKit skipped and a comment why. Test what a forced color depends on, such as border style and width, in every engine. For a part with `forced-color-adjust: none` (see [styling.md](styling.md#forced-colors)), assert it and what it holds keep their own colors (ColorPicker's thumb).
- Assert a look several components share through one stylesheet with its shared helper in `src/tests/fixtures`: the accent hover and focus ring in `accent.ts`, the listbox option look from `surface.css` with `expectOptionLook` in `tokens.ts`, a field's layout, frame and focus ring from `field.css` with the helpers in `field.ts`.
- A library component whose start and end sides differ (an icon at one end, asymmetric padding) gets a right-to-left test asserting the mirrored layout on screen, like [the combobox's chevron](../../src/tests/combobox/Combobox.svelte.test.ts).

## Interaction

Interact through `userEvent` and locators, as a user would. Where they can't produce the case under test, use the tool below; "comment" means the call carries a comment saying why.

| Situation                                                                                                                                  | Use                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| A framework event (SvelteKit's `afterNavigate`)                                                                                            | Mock the hook with `vi.fn()` and call the callback the code registered                                                                 |
| Timing between pointer moves (crossing a gap within a delay)                                                                               | `commands.movePointer` (`src/tests/fixtures/pointer.ts`): one command for all moves, where each `userEvent` call can outlast the delay |
| `userEvent.hover` would scroll, and scroll position is under test                                                                          | `commands.movePointer`, comment                                                                                                        |
| A gesture `userEvent` can't express (pressing beside any element, dragging with the button held)                                           | `commands.dragPointer` (same file)                                                                                                     |
| Keys with timed gaps (typeahead within its pause)                                                                                          | `commands.typeSlowly` (`src/tests/fixtures/keyboard.ts`)                                                                               |
| A hover a list must see as a move: lists ignore a `pointermove` that goes nowhere, and an earlier test can leave the pointer on the target | `hoverOption` or `hoverClippedOption` (`src/tests/fixtures/option-pointer.ts`)                                                         |
| A click that doesn't move focus (Safari on macOS, assistive technology), or where its hover would change the behavior (pausing a carousel) | The element's `click()`, comment: `userEvent.click` hovers, then focuses in every engine                                               |
| A press that doesn't move focus (Safari on macOS), which no engine the tests run reproduces                                                | Dispatch a cancelable `mousedown` and assert its `defaultPrevented`, then the element's `click()`, comment                             |
| Focus where no user action takes it (an inert element, a dialog with tabbable content)                                                     | `focus()`, comment                                                                                                                     |
| A pointer type Playwright can't move in every engine (a finger across a menu)                                                              | Dispatch a `PointerEvent` with that `pointerType`, comment                                                                             |
| An event only assistive technology fires (a `contextmenu` with no point)                                                                   | Dispatch it on the element, comment                                                                                                    |
| A key only some engines deliver (to a disabled slider thumb Firefox keeps focused)                                                         | Dispatch the `keydown` on the element so its guard runs in every engine, comment                                                       |
| An element at an exact scroll position (the viewport's edge, where an `IntersectionObserver` reports it)                                   | `scrollIntoView()`, comment: engines size wheel deltas differently                                                                     |
| A browser state a test can't enter (a hidden page)                                                                                         | Stub what the browser reports (`document.hidden`) and dispatch its event (`visibilitychange`), comment                                 |

Move a component's own timers (a toast's time, a carousel's rotation) with `advanceableTimers` from `src/tests/fixtures/timers.ts` rather than waiting them out, so a test takes no longer than its steps. Vitest moves faked time on while an action or a retrying assertion runs, so assert a timer's exact end only across direct calls, as its comment explains. Waits that belong to the browser or to the test's own pacing (`typeSlowly`, `movePointer`) stay real.

## Mocks

Mock callbacks with `vi.fn()` (in stories, Storybook's `fn()`), and assert by what the calls mean:

- One call or none: `toHaveBeenCalledExactlyOnceWith` or `not.toHaveBeenCalled`.
- Several calls by design (an `onkeydown` that sees a modifier before Tab): `toHaveBeenCalledWith` with `expect.objectContaining`.
- Only the last call matters (`onchange` during a drag): `toHaveBeenLastCalledWith`.
- The sequence is the behavior (a carousel's `onchange` through its slides): compare `mock.calls` with the expected list, which pins calls, order and count.
- Order between mocks: `mock.invocationCallOrder`.
- A real timer may already have called it: compare `mock.calls.length` before and after the action.

## Form controls and server rendering

Test [form controls](components.md#form-controls) inside a real `<form>`: the `FormData` entries, `checkValidity()` with `required` for a control that can be empty, nothing submitted when disabled, `reset` restoring the value and calling `on<event>`, and the `aria-invalid` / `aria-describedby` wiring.

Prove a library component [renders on the server](components.md#server-rendering) with two tests, which `src/tests/tooling/server-rendering.test.ts` requires:

- `<Name>.server.test.ts` calls `render()` from `svelte/server` once per prop that changes what the page shows, submits or links up before JavaScript loads (not a prop only copied onto an element, like `placeholder`, `class` or `style`), and asserts that state, distinct IDs across two instances, and, in one render, that other attributes land on the primary element, through `serverElements` (`src/tests/fixtures/server-html.ts`). No snapshots.
- `<Name>.hydration.svelte.test.ts` gets the same HTML from `commands.renderOnServer(modulePath, props)` for every state the Node test renders, puts it in a `<form>`, calls `hydrate()` and `flushSync()`, and asserts: nothing logged to `console.warn` or `console.error`; each element found before hydrating is the same node after (`toBe`); every attribute, text and field value is unchanged (Svelte rewrites mismatches silently); and the component still works. An attribute rewritten on mount by design (Toolbar's roving `tabindex`) may go in `expectAdopted`'s `except` if another test asserts its value after mounting.
- Props sent to `renderOnServer` must be serializable: switch snippets and callbacks on with plain flags in a fixture wrapper (`src/tests/fixtures/ComboboxFixture.svelte`), and render the same wrapper in the Node test.

The right-to-left and server-rendering rules cover `src/lib`, which consumers ship. The docs site's own components are covered by rendering every page (see [docs-site.md](docs-site.md#accessibility)).
