# Stories

Every story is a test. The `storybook` Vitest project renders each one in Chromium, with the OS color scheme emulated as light, and fails it if it throws, its `play` function fails, or [axe](https://github.com/dequelabs/axe-core) finds a violation. The `storybook-dark` project renders again, with the OS dark, only the stories tagged `dark`, which prove the preview follows the OS: a component's dark look is checked by its forced-dark story (below), and the color pairs its other states paint by [`contrast.test.ts`](../../src/tests/tooling/contrast.test.ts).

Stories show states; [tests](testing.md) prove behavior. Assert keyboard paths, callbacks and edge cases in `src/tests`.

## Writing stories

- Create stories with `preview.meta()`, titled `Components/<Name>` and tagged `autodocs`.
- Put shared args on the meta, give the component's own callback props `fn()` (not native event handlers it forwards), and turn off controls for props whose type includes arrays or functions.
- Write one story per meaningful state or customization point: default, with value, disabled, each snippet, theming, and a stress case.
  - The stress case fills the component (many options), or for a component with no list, shows its largest layout, such as Calendar's six-week month with a long month name. A component with no content and no size of its own, such as Separator, has none.
  - Skip a story where axe would see nothing new: a prop that changes only semantics (Accordion's `headingLevel`), or an attribute or custom property that only resizes the component (TextArea's `rows`, `--slider-block-size`); the tests and docs cover these. A focus state (Button's "Focused") still gets a story, though axe doesn't check focus rings, so the ring can be seen against each surface it's drawn on.
  - Skip a state driven by the clock, such as Calendar's today marker: the story would change daily, so the tests cover it with the clock pinned.
- A component whose layout differs between its start and end sides, such as uneven inline padding or something at one end, gets a "Right to left" story: labels in a right-to-left language inside `<div dir="rtl" lang="…">`, with any popup opened. Text aligning to the start side doesn't count.
- Every component has a story in the `forced-dark` wrapper, as `src/tests/tooling/dark-stories.test.ts` requires: it is the only story axe checks dark. When a component paints a text color on a surface no pair in `contrast.test.ts` covers, add the pair.
- Theme stories with the shared `brand` (subtree theme) and `forced-dark` (dark subtree on a light page) wrappers in [`src/stories/themes.css`](../../src/stories/themes.css), adding only the story's own layout, so every component is checked against the same theme.
- Set states through `args`, snippets included: a snippet declared at the top level of the stories file can be an arg (`children: save`). Use a `template` snippet when a story needs wrapper markup or a snippet that depends on the story's args; a second instance a template shows beside the args-driven one may set its state inline.

## Play functions

- Use `play` to reach a state args can't express, such as an open popup or a typed query, and assert only that the state was reached. Axe checks only what's rendered, so a state no story reaches gets no a11y check.
- Open a non-modal popup with `play` even when it has an `open` prop, as Popover's stories do: a user's open moves focus into it, while one opened through args closes as soon as focus or a click lands elsewhere.
- Give every popup or overlay a story that opens it, the themed story included, so its contrast is checked in both color schemes.
- A modal opened through `args` makes the rest of the page inert, the autodocs page included, so render a modal component's stories each in its own frame: `parameters: { docs: { story: { inline: false, height: '…' } } }` on the meta, as Dialog's do.
- Share `play` steps through a helper in `<script module>` (e.g. `openList(context, query?)`).

## Accepting an a11y violation

Disable the single rule on the single story, with a comment explaining why; every other check stays on:

```svelte
<!-- The brand accent fails contrast on this surface; tracked in <issue link>. -->
<Story
	name="On brand surface"
	parameters={{ a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } }}
/>
```
