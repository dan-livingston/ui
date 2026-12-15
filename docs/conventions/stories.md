# Stories

Every story is a test. The `storybook` and `storybook-dark` Vitest projects render each one in Chromium, with the OS color scheme emulated as light and as dark, and fail it if it throws, if its `play` function fails, or if [axe](https://github.com/dequelabs/axe-core) finds an accessibility violation. The preview follows the OS scheme; its toolbar switches it while viewing.

Stories show states; [tests](testing.md) prove behavior. Keyboard paths, callbacks and edge cases are asserted in `src/tests`, where they're faster to write and debug.

## Writing stories

- Create stories with `preview.meta()`, titled `Components/<Name>` and tagged `autodocs`.
- Put shared args on the meta, give the component's own callback props `fn()` (not native event handlers it forwards), and turn off controls for props whose type includes arrays or functions.
- Write one story per meaningful state or customization point: default, with value, disabled, each snippet, theming, and a stress case such as many options. A prop that changes only semantics and not what's shown, such as Accordion's `headingLevel`, needs no story: axe sees nothing new, so its control and the tests cover it. Nor does a state driven by the clock, such as Calendar's today marker: a story of it would change from day to day, so the tests cover it with the clock pinned. For a component with no list to fill, the stress case is its largest layout, such as Calendar's six-week month with a long month name. Nor does a custom property or attribute that only resizes the component, such as `--slider-block-size`, `--color-picker-area-block-size` or TextArea's `rows`: axe sees nothing new, and the tests and docs cover it. A component with no content and no size of its own, such as Separator, whose line looks the same at any length, needs no stress case.
- A component whose layout differs between its start and end sides gets a "Right to left" story: labels in a right-to-left language inside `<div dir="rtl" lang="…">`, with any popup opened. Text that lines up with the start side doesn't count, so Command, with even padding and nothing at one end, has no such story.
- Theme stories with the shared wrappers in [`src/stories/themes.css`](../../src/stories/themes.css): `brand` for a subtree theme and `forced-dark` for a dark subtree on a light page. A story adds only its own layout to them, so every component is checked against the same theme.
- Set states through `args`, snippets included: a snippet declared at the top level of the stories file can be passed as an arg (`children: save`, `panel: fact`). Use a `template` snippet when a story needs wrapper markup, or a snippet that depends on the story's own args. A template that shows a second instance beside the args-driven one, such as an open one in a theme story, may set that instance's state inline.

## Play functions

- Use `play` to reach a state args can't express, such as an open popup or a typed query, and assert only that the state was reached. A non-modal popup counts even when the component has an `open` prop, as Popover does: opening it as a user does moves focus into it, and one opened through args would close as soon as focus or a click lands elsewhere. Axe checks only what's rendered, so a state no story reaches is a state no a11y check covers.
- Give every popup or overlay a story that opens it, including in the themed story. Every story runs in both color schemes, so that checks its contrast in each.
- A modal opened through `args` makes the rest of the page inert, the autodocs page included, so render a modal component's stories each in its own frame there: `parameters: { docs: { story: { inline: false, height: '…' } } }` on the meta, as Dialog's do.
- Share `play` steps through a helper in `<script module>` (e.g. `openList(context, query?)`).

## Accepting an a11y violation

Disable the single rule on the single story, with a comment explaining why:

```svelte
<!-- The brand accent fails contrast on this surface; tracked in <issue link>. -->
<Story
	name="On brand surface"
	parameters={{ a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } }}
/>
```

Every other check stays on for that component.
