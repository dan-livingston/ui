# Styling

Shared values are design tokens: `--ui-*` custom properties in [`src/lib/styles/tokens.css`](../../src/lib/styles/tokens.css).

## Using tokens

- Style with tokens directly (`var(--ui-color-accent)`), with no fallback or local copy. Hard-code only a value intrinsic to one component (an icon's stroke width, a motion duration until a theme needs to change it), or one sized to the text it sits beside in font-relative units (a chevron `1cap` tall), which a token would only let a theme pull out of line with that text.
- Import `../styles/tokens.css` in each component's `<script>`, so tokens load with any component an app uses.
- Derive values inside the component (`color-mix(in oklch, var(--ui-color-accent) 15%, transparent)`).
- Expose a `--<component>-*` property only for a knob no token covers (`--combobox-max-block-size`), named after the logical property it sets, or `--<component>-size` where it sets both sides of a shape that must stay square, with a fallback.
- A property library code sets to feed its own stylesheet is internal: name it `--<module>-*`, never `--ui-*`, with no fallback, and leave it out of the docs. That covers one set inline (`--popup-area`, set by `createPopup`) and one a stylesheet sets for its own rules to share (Button's `--button-fill`, which its variants' hover and forced-colors rules read).

## Defining tokens

- Name tokens `--ui-<category>-<name>`. Categories: `color`, `space` (a numbered scale, 1 = 0.25rem), `radius`, and single-purpose names (`--ui-focus-ring-width`, `--ui-shadow-popover`).
- Add a token once a second component needs the value; keep a one-user token others plausibly will need (a spacing step, a radius). Off-scale spacing needs a reason.
- Give each color token `light-dark(oklch(…), oklch(…))`, both meeting the same contrast as their counterparts in the other tokens ([`colors.test.ts`](../../src/tests/tooling/colors.test.ts) enforces the form). Story passes check text contrast in each scheme; axe checks only text, so add a token that marks a boundary or state to the list in [`contrast.test.ts`](../../src/tests/tooling/contrast.test.ts), which checks its 3:1 against `--ui-color-bg`.
- Give a gray (chroma 0) the hue `none` (`oklch(100% 0 none)`): `color-mix(in oklch, …)` interpolates hue, so a gray at hue 0 pulls an accent mixed into it toward pink, while `none` takes the other color's hue.
- Give tokens literal values. A `var()` in a custom property resolves where it's declared, so a derived token wouldn't follow an override of its source further down the tree.
- Declare tokens under `:where(:root)`, so any consumer rule overrides them.

## Specificity

A consumer's styles beat a component's regardless of specificity or load order, provided they're unlayered (unlayered rules, the library's included, beat every layered rule).

- Wrap every selector in `src/lib` styles, nested ones included, in `:where()` (`:where(.description, .error)`, `&:where(:disabled)`), so every rule is 0,0,0. Svelte scopes inside `:where()`.
- A pseudo-element can't go inside `:where()`, so only `::backdrop` and Edge's `::-ms-reveal` may follow a wrapped selector, at 0,0,1, which a consumer naming their element still beats. Nest it (`&::backdrop` inside `:where(.dialog)`): Svelte scopes a top-level `:where(.dialog)::backdrop` outside the `:where()`. Allowing another means adding it to [`specificity.test.ts`](../../src/tests/tooling/specificity.test.ts) with a reason.
- With every rule equal, source order decides: put state rules after the base rules they override.
- [`specificity.test.ts`](../../src/tests/tooling/specificity.test.ts) enforces this.

## Colors

- Write every color in `oklch()`, translucent ones included (`oklch(0% 0 none / 0.12)`), and mix with `color-mix(in oklch, …)`, so themes can be tuned for contrast by lightness alone. `transparent` and `currentColor` are fine.
- Use system colors (`Highlight`, `CanvasText`) only inside `@media (forced-colors: active)`: elsewhere they ignore the tokens. Tooling that stands in for an app's page (the Storybook preview's `Canvas`) is exempt.
- A color that is data rather than style (a `#rrggbb` value in a script) takes the form its consumer expects; convert it to `oklch()` before painting it (ColorPicker's `oklchOf`).
- A gradient that must reproduce another color model may interpolate in it (`in hsl longer hue`), with its stops still in `oklch()`.
- `colors.test.ts` enforces this section, reading a `.svelte` file's markup, styles and inline styles but not the rest of its script.

## Forced colors

Forced colors mode (Windows High Contrast) replaces the page's colors with a user palette (`Canvas` backgrounds, `CanvasText` text and borders), which axe doesn't check.

- Keep every state (active, selected, invalid, disabled) visible. Text, outlines, border widths, icons and opacity survive; colors and backgrounds don't.
- Restate a state shown only by color or background inside `@media (forced-colors: active)`, nested in the state's rule, with the system colors a native control uses: `Highlight`/`HighlightText` for an active option, `SelectedItem`/`SelectedItemText` for a selected item such as a checked box, `GrayText` for disabled text. Where no native control has one, draw an outline or border. A state always shown with text, such as an invalid field's error message, needs nothing more.
- Leave out `forced-color-adjust: none`: the browser already keeps author system colors, and the property is inherited, so content inside (a snippet's) would stop adapting. Exception: an element whose colors are its content, like an image, and that holds nothing a consumer supplies (ColorPicker's area), sets it, or forced colors would blank what the component exists to show. Anything inside it must then stay visible on any color by itself.
- Test each such state with forced colors emulated (see [testing.md](testing.md)), as [the combobox's active option is](../../src/tests/combobox/Combobox.svelte.test.ts).

## Direction

Components support right-to-left text, with `dir="rtl"` on the page or a subtree. Exception: Firefox misplaces a popup whose direction differs from the page's ([bug 2019601](https://bugzilla.mozilla.org/show_bug.cgi?id=2019601)). Vertical writing modes aren't promised or tested.

- Lay out with logical properties only: `inset-inline-end`, not `right`; `inline-size`, not `width`; `padding-block`/`padding-inline`, not a multi-value `padding`; `anchor-size(inline)`, not `anchor-size(width)`. A one-value shorthand (`margin: 0`) is fine.
- Move nothing sideways with `translate` or `transform`: there's no logical x axis. Centre with `inset-block: 0; margin-block: auto` or a grid.
- Mirror a value with no logical form (a `background-position`, a `box-shadow` offset) under `:dir(rtl)`.
- [`logical-properties.test.ts`](../../src/tests/tooling/logical-properties.test.ts) enforces the first two in `src/lib` and `src/stories`, inline styles included; review checks the mirroring.

## Motion

- Put every `transition`, `animation` and `scroll-behavior: smooth`, fades included, inside `@media (prefers-reduced-motion: no-preference)`, so nothing moves for a user who asked for reduced motion, and a forgotten query means no motion rather than unwanted motion. Setting them to `none` is fine anywhere.
- Animate only with CSS, where that query reaches. Svelte's `transition:`, `in:`, `out:` and `animate:`, `svelte/motion`, `element.animate()` and script `behavior: 'smooth'` ignore it.
- [`motion.test.ts`](../../src/tests/tooling/motion.test.ts) enforces this.

## Theming

Themes are token overrides: on `:root` for an app, or on an element or component for a subtree (`<Combobox --ui-color-accent="…" />`). Styles stay scoped to their component.

Dark mode follows the `color-scheme` in effect where a component sits, through the `light-dark()` tokens, and so do native parts such as scrollbars. An app is light until it opts in with `color-scheme: light dark` on `:root`, or `dark` on `:root` or a subtree; a dark subtree on a light page needs its own `background: var(--ui-color-bg)`, since labels sit on whatever is behind them.

- Never set `color-scheme` in `src/lib`: an import shouldn't change the page's canvas and native controls. `colors.test.ts` enforces this. Only a function the app calls to apply a person's choice may set it, as [`src/lib/color-scheme`](../../src/lib/color-scheme) does.
- Override a color token with `light-dark()` too, as [the stories' themes](../../src/stories/themes.css) do; a plain value shows in both schemes.
