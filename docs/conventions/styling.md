# Styling

Shared values are design tokens: `--ui-*` custom properties in [`src/lib/styles/tokens.css`](../../src/lib/styles/tokens.css).

## Using tokens

- Style components with tokens directly (`var(--ui-color-accent)`), without fallbacks or local copies. Hard-code a value only when it's intrinsic to one component, such as an icon's stroke width.
- Import `../styles/tokens.css` in each component's `<script>`, so tokens load with whichever components an app uses.
- Derive values inside the component (`color-mix(in oklch, var(--ui-color-accent) 15%, transparent)`).
- Expose a component-specific property (`--<component>-*`) only for a knob no token covers, such as `--combobox-max-height`, and give it a fallback.
- A property that library code sets inline to pass a value to its own stylesheet (`--popup-area`, set by `createPopup`) is internal, not a knob: name it `--<module>-*`, never `--ui-*`, and give it no fallback. It isn't public API.

## Defining tokens

- Name tokens `--ui-<category>-<name>`. Categories: `color`, `space` (a numbered scale where 1 = 0.25rem), `radius`, and single-purpose names (`--ui-focus-ring-width`, `--ui-shadow-popover`).
- Add a token once a second component needs the value. Keep a token that one component uses while others plausibly will (a spacing step, a radius). Keep spacing on the scale; an off-scale value needs a reason.
- Give tokens literal values. A `var()` inside a custom property is resolved where it's declared, so a token derived from another at `:root` wouldn't follow an override of its source further down the tree.
- Declare tokens under `:where(:root)`, so any consumer rule overrides them regardless of specificity or load order.
- Token names are public API: renaming one is a breaking change.

## Specificity

A consumer's styles beat a component's, whatever their specificity or load order, just as with tokens. The guarantee covers consumer CSS outside cascade layers: unlayered rules, the library's included, beat every layered rule, so a consumer who puts their styles in layers can lose to the library.

- Wrap every selector in a component's `<style>` in `:where()` (`:where(input)`, `:where(.description, .error)`), and nested ones too (`&:where(:disabled)`, `&:where([aria-invalid='true'])`). Svelte scopes inside `:where()`, so every rule has specificity 0,0,0.
- With every rule equal, source order decides: put state rules after the base rules they override.
- The same goes for a stylesheet in `src/lib` (`popup.css`): wrap every selector in `:where()`.
- [`src/tests/tooling/specificity.test.ts`](../../src/tests/tooling/specificity.test.ts) compiles each component, reads each stylesheet, and enforces this.

## Colors

Write every color in `oklch()`, translucent ones included (`oklch(0% 0 0 / 0.12)`), and mix in OKLCH (`color-mix(in oklch, …)`). The keywords `transparent` and `currentColor` are fine as they are. OKLCH lightness is perceptually even, so themes can be built and checked for contrast by adjusting L alone. [`src/tests/tooling/colors.test.ts`](../../src/tests/tooling/colors.test.ts) enforces this.

## Theming

Themes are token overrides: on `:root` for a whole app, or on an element or component for a subtree (`<Combobox --ui-color-accent="…" />`). Styles stay scoped to their component.
