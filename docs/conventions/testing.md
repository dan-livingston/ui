# Tests

`*.svelte.test.ts` files run in Chromium, Firefox and WebKit through `vitest-browser-svelte`; plain `*.test.ts` files run in Node. Stories run as tests too: see [stories.md](stories.md). Tests that enforce a convention or check tooling config across the repo go in `src/tests/tooling/`.

- Query by role, adding the accessible name when the role alone matches more than one element (`getByRole('combobox', { name: 'Fruit' })`). Text that isn't interactive and has no accessible name, such as a description, an error or an empty-state message, is queried with `getByText`.
- Assert what users and assistive technology perceive: text, `value`, focus, ARIA state (`aria-expanded`, `aria-selected`, `aria-activedescendant`), and, for theming, the computed style that shows a token override took effect.
- Where the behavior is visual, such as a popup's placement, size or clipping, or a consumer style winning, assert it on screen: bounding rects, `elementFromPoint` (through `isOnTop` in `src/tests/fixtures`), or the computed style that shows the outcome.
- For a state's look in forced colors mode, turn it on with `commands.emulateForcedColors('active')` (from `src/tests/fixtures/forced-colors.ts`), turn it off in `onTestFinished`, and assert the computed colors against the system colors they should resolve to. All three engines support the emulation.
- When a test checks where an attribute or ref lands, assert the attribute or reference itself. Reach elements with no role from a role-queried locator (`input.element().closest(…)`), not with `document.querySelector`.
- Interact through `userEvent` and locators, as a user would.
- Name each test after a behavior ("reverts unfinished text on blur").
- A component whose layout differs between its start and end sides (an icon at one end, asymmetric padding) gets a test in right-to-left text that asserts the mirrored layout on screen, as [the combobox's chevron](../../src/tests/combobox/Combobox.svelte.test.ts) does.
- Test [form controls](components.md#form-controls) inside a real `<form>`: the `FormData` entries, `checkValidity()` with `required`, nothing submitted when disabled, `reset` restoring the value and calling `on<event>`, and the `aria-invalid` / `aria-describedby` wiring.
- Fix every bug with a test that reproduces it.
- Mock callbacks with `vi.fn()` (in stories, Storybook's `fn()`), and assert them with `toHaveBeenCalledExactlyOnceWith` or `not.toHaveBeenCalled`. Assert call order between mocks with `mock.invocationCallOrder`.
