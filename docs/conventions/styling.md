# Styling

Shared values are design tokens: `--ui-*` custom properties in [`src/lib/styles/tokens.css`](../../src/lib/styles/tokens.css).

## Using tokens

- Style components with tokens directly (`var(--ui-color-accent)`), without fallbacks or local copies. Hard-code a value only when it's intrinsic to one component, such as an icon's stroke width. Motion durations count as intrinsic, as the chevron's 150ms turn in Disclosure and Accordion does, until a theme needs to change one.
- Import `../styles/tokens.css` in each component's `<script>`, so tokens load with whichever components an app uses.
- Derive values inside the component (`color-mix(in oklch, var(--ui-color-accent) 15%, transparent)`).
- Expose a component-specific property (`--<component>-*`) only for a knob no token covers, such as `--combobox-max-block-size`, and give it a fallback. Name a knob after the logical property it sets.
- A property that library code sets inline to pass a value to its own stylesheet (`--popup-area`, set by `createPopup`) is internal, not a knob: name it `--<module>-*`, never `--ui-*`, and give it no fallback. It isn't public API.

## Defining tokens

- Name tokens `--ui-<category>-<name>`. Categories: `color`, `space` (a numbered scale where 1 = 0.25rem), `radius`, and single-purpose names (`--ui-focus-ring-width`, `--ui-shadow-popover`).
- Add a token once a second component needs the value. Keep a token that one component uses while others plausibly will (a spacing step, a radius). Keep spacing on the scale; an off-scale value needs a reason.
- Give each color token a light and a dark value with `light-dark(oklch(…), oklch(…))`, both meeting the same contrast as their counterparts. [`src/tests/tooling/colors.test.ts`](../../src/tests/tooling/colors.test.ts) enforces the form. The story passes check text contrast in each scheme; [`src/tests/tooling/contrast.test.ts`](../../src/tests/tooling/contrast.test.ts) checks the 3:1 that the border, accent and danger colors need against `--ui-color-bg` (axe checks only text), so add a token that marks a boundary or state to its list.
- Give a gray (chroma 0) the hue `none` (`oklch(100% 0 none)`). `color-mix(in oklch, …)` interpolates hue, so a gray at hue 0 turns an accent mixed into it toward pink; `none` takes the other color's hue.
- Give tokens literal values. A `var()` inside a custom property is resolved where it's declared, so a token derived from another at `:root` wouldn't follow an override of its source further down the tree.
- Declare tokens under `:where(:root)`, so any consumer rule overrides them regardless of specificity or load order.

## Specificity

A consumer's styles beat a component's, whatever their specificity or load order, just as with tokens. The guarantee covers consumer CSS outside cascade layers: unlayered rules, the library's included, beat every layered rule, so a consumer who puts their styles in layers can lose to the library.

- Wrap every selector in a component's `<style>` in `:where()` (`:where(input)`, `:where(.description, .error)`), and nested ones too (`&:where(:disabled)`, `&:where([aria-invalid='true'])`). Svelte scopes inside `:where()`, so every rule has specificity 0,0,0.
- A pseudo-element can't go inside `:where()`, so the exceptions are `::backdrop` after a wrapped selector (nested as `&::backdrop` in `:where(.dialog)`, since Svelte scopes a top-level `:where(.dialog)::backdrop` outside the `:where()`), at 0,0,1, and likewise Edge's `::-ms-reveal`, which PasswordField hides so its own toggle is the only one. A consumer's rule for either names their element too (`.confirm::backdrop`), so it still wins.
- With every rule equal, source order decides: put state rules after the base rules they override.
- The same goes for a stylesheet in `src/lib` (`popup.css`): wrap every selector in `:where()`.
- [`src/tests/tooling/specificity.test.ts`](../../src/tests/tooling/specificity.test.ts) compiles each component, reads each stylesheet, and enforces this.

## Colors

Write every color in `oklch()`, translucent ones included (`oklch(0% 0 none / 0.12)`), and mix in OKLCH (`color-mix(in oklch, …)`). The keywords `transparent` and `currentColor` are fine as they are, and system colors (`Highlight`, `CanvasText`) are fine inside `@media (forced-colors: active)`, but nowhere else in `src/lib` or `src/stories`: outside forced colors they ignore the tokens, so a theme can't reach them. Tooling that stands in for an app's page, such as the Storybook preview painting `Canvas`, may use them. OKLCH lightness is perceptually even, so themes can be built and checked for contrast by adjusting L alone. A color that is data rather than style, such as ColorPicker's `#rrggbb` value in a script, takes the form its consumer expects; ColorPicker converts it with `oklchOf` before painting it. A gradient that must reproduce a color model other than OKLCH may interpolate in that model, as ColorPicker's hue track sweeps `in hsl longer hue` so its hues line up with the slider's HSV degrees; its stops are still written in `oklch()`. [`src/tests/tooling/colors.test.ts`](../../src/tests/tooling/colors.test.ts) enforces this, reading a `.svelte` file's markup, styles and inline styles, but not the rest of its scripts.

## Forced colors

In forced colors mode (Windows High Contrast), the browser replaces the page's colors with a small user-chosen palette: backgrounds become `Canvas` and text and borders `CanvasText`, so a state shown only by a color or a background vanishes. axe doesn't catch this.

- Every state (active, selected, invalid, disabled) must stay visible under forced colors. Text, outlines, border widths, icons and opacity survive; colors and backgrounds don't. The combobox's invalid state needs nothing more, since its error message always shows with it.
- A state shown only by a color or a background is restated inside `@media (forced-colors: active)`, nested in the state's rule, with the system colors a native control uses for it: `Highlight` and `HighlightText` for the active option, `SelectedItem` and `SelectedItemText` for a selected item such as a checked box, `GrayText` for disabled text. Where no native control has one, draw an outline or border instead.
- The browser keeps system colors an author sets, so `forced-color-adjust: none` isn't needed for them. Avoid it: it's inherited, so it would also stop the content inside, such as a snippet's, from adapting. One exception: an element whose colors are its content, as an image's are, and that holds nothing a consumer supplies, such as ColorPicker's area, hue track and swatch, sets it, or forced colors would blank what the component exists to show. Whatever it holds, such as ColorPicker's thumbs, must then stay visible on any color by itself.
- Test each such state with forced colors emulated (see [testing.md](testing.md)), as [the combobox's active option is](../../src/tests/combobox/Combobox.svelte.test.ts).

## Direction

Components support right-to-left text, whether `dir="rtl"` is on the page or on a subtree. One exception is a browser bug: Firefox misplaces a popup whose direction differs from the page's, such as one inside a right-to-left subtree of a left-to-right page ([bug 2019601](https://bugzilla.mozilla.org/show_bug.cgi?id=2019601)). Vertical writing modes aren't promised or tested, though logical properties take them most of the way.

- Lay out with logical properties only: `inset-inline-end`, not `right`; `inline-size`, not `width`; `padding-block` and `padding-inline`, not a multi-value `padding`; `anchor-size(inline)`, not `anchor-size(width)`. A one-value shorthand (`margin: 0`, `inset: auto`) is the same on every side, so it's fine.
- Don't move things sideways with `translate` or `transform`: there's no logical x axis. Centre with `inset-block: 0; margin-block: auto` or a grid instead.
- A value with no logical form, such as a `background-position` or a `box-shadow` offset, is mirrored under `:dir(rtl)`.
- [`src/tests/tooling/logical-properties.test.ts`](../../src/tests/tooling/logical-properties.test.ts) enforces logical properties and sideways moves in `src/lib` and `src/stories`, inline styles included; it can't check `:dir(rtl)` mirroring, so review does.

## Motion

Put every `transition`, `animation` and `scroll-behavior: smooth` inside `@media (prefers-reduced-motion: no-preference)`, fades included, so nothing moves for a user who asked for reduced motion, and a forgotten query means no motion rather than unwanted motion. Setting them to `none` is fine anywhere.

Move things only with CSS, where that query reaches. Svelte's `transition:`, `in:`, `out:` and `animate:` directives, `svelte/motion`, `element.animate()` and `behavior: 'smooth'` in script all run whatever the user asked for. [`src/tests/tooling/motion.test.ts`](../../src/tests/tooling/motion.test.ts) enforces this.

## Theming

Themes are token overrides: on `:root` for a whole app, or on an element or component for a subtree (`<Combobox --ui-color-accent="…" />`). Styles stay scoped to their component.

Dark mode follows the CSS `color-scheme` in effect where a component sits, through the `light-dark()` color tokens. The library never sets `color-scheme`: an app is light until it opts in, with `color-scheme: light dark` on `:root` to follow the OS, or `dark` on `:root` or a subtree to force it. A forced-dark subtree on a light page needs its own background (`background: var(--ui-color-bg)`), since text such as a label sits on whatever is behind it. The same property turns native parts such as scrollbars and the caret dark, so they always match the tokens.

- Never set `color-scheme` in `src/lib`. It changes the page's canvas and native controls, which an import shouldn't do. `colors.test.ts` enforces this.
- Override a color token with `light-dark()` too, as [the stories' shared themes](../../src/stories/themes.css) do. A plain value shows in both schemes.
