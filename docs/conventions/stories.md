# Stories

Every story is a test. The `storybook` Vitest project renders each one in Chromium and fails it if it throws, if its `play` function fails, or if [axe](https://github.com/dequelabs/axe-core) finds an accessibility violation.

Stories show states; [tests](testing.md) prove behavior. Keyboard paths, callbacks and edge cases are asserted in `src/tests`, where they're faster to write and debug.

## Writing stories

- Create stories with `preview.meta()`, titled `Components/<Name>` and tagged `autodocs`.
- Put shared args on the meta, give the component's own callback props `fn()` (not native event handlers it forwards), and turn off controls for props whose type includes arrays or functions.
- Write one story per meaningful state or customization point: default, with value, disabled, each snippet, theming, and a stress case such as many options.
- A component whose layout differs between its start and end sides gets a "Right to left" story: labels in a right-to-left language inside `<div dir="rtl" lang="…">`, with any popup opened.
- Set states through `args`. Use a `template` snippet when a story needs snippets or wrapper markup.

## Play functions

- Use `play` to reach a state args can't express, such as an open popup or a typed query, and assert only that the state was reached. Axe checks only what's rendered, so a state no story reaches is a state no a11y check covers.
- Give every popup or overlay a story that opens it, including in the themed story, so contrast is checked in every theme.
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
