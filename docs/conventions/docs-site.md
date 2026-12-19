# Docs site

The docs site is for the library's users. It lives in `src/routes` (SvelteKit, mdsvex, `adapter-static`) and deploys to GitHub Pages on every push to `main`. It never embeds or imports stories: Storybook stays an internal workbench. Contributor docs, like this file, stay in `docs/`.

```
src/routes/(docs)/+layout.svelte                         the docs' chrome: header, sidebar, main
src/routes/(docs)/components/tabs/+page.md               the component's page
src/routes/(docs)/components/tabs/examples/Basic.svelte  one example
src/routes/(demos)/                                      full-screen demo apps (see demos.md)
src/site/                                                layout pieces, page templates, Example, Api
src/site/vite/                                           the ?example plugin and the generated references
src/tests/site/                                          their tests
```

Every docs page lives in the `(docs)` route group, whose layout is the chrome; the root has no layout of its own, so a [demo](demos.md) in `(demos)` gets none of it. A group isn't part of a URL, and `resolve()` takes a route's ID with its group: `resolve('/(docs)/tokens')`. A URL built at runtime from a page's file, as the sidebar's links are, has no group already, and goes to `resolve()` as it is.

## Pages

- Each page is a `+page.md`, listed in the sidebar just by existing (no nav manifest), titled by its `#` heading. Its frontmatter gives its `section` (`Getting started`, `Guides`, `Components` or `Demos`) and an optional `order`; ordered pages come first, the rest alphabetically. A page with no section fails the build, except the landing page, `src/routes/(docs)/+page.md`: it has no section, stays out of the sidebar, and the site name links to it.
- Link to another page by its file, relative to yours: `[the API](../tabs/+page.md#api)`. mdsvex adds the route and base path, so never write `/ui`. A link to a missing page or heading fails the build.
- Take the package name, in install commands and imports, from `package.json`: import `name` in the page's script and make the fence's `{name}` live with `[!eval ="{name}"]`.

````md
```js
import { Tabs } from '{name}'; // [!eval ="{name}"]
```
````

### Component pages

A component's page is `src/routes/(docs)/components/<kebab-name>/+page.md`, uses the component template, and has these sections, in order:

1. **Title and summary**: the component's name as the `#` heading, and a one-line summary.
2. **Hero example**: the most common use, live, in `examples/Basic.svelte`; the landing page shows it on the component's card. Its markup is library components only, with no wrapper or surrounding text such as a value readout; a component opened from a trigger, such as Dialog, has its trigger Button beside it, and one most often shown inside another library component, such as Kbd in a Button, sits inside it. `src/tests/tooling/docs-pages.test.ts` enforces this.
3. **Import**: the component's `import` line.
4. **Usage**: one example per customization point: each optional snippet, the states, theming a subtree, and right to left when the layout differs between start and end sides, such as uneven inline padding or something at one end (text aligning to the start side doesn't count).
   - A required snippet, such as Tabs' `panel`, appears in every example; it gets its own example only when its content can be more than text, such as Disclosure's `summary` holding an icon that must stay out of the accessible name.
   - A point the hero already shows, such as Dialog's `open`, gets a subsection that leans on the hero, not a second example.
   - A point that shows only partway through an interaction another example already walks through, such as RangeCalendar's `endPrompt` in its Value example, shares that example.
   - A point with no visible effect, such as Wizard's `headingLevel`, gets a subsection with no example: a live one would look just like the hero.
   - A point that takes effect only alongside another, such as Combobox's `removeButtonLabel` with `multiple`, shares that point's example.
   - A point that can't be shown live without failing the page's accessibility check, such as Sidebar's `landmark="complementary"` (an `<aside>` mustn't sit inside `main`), gets a code block instead.
5. **Accessibility**: a link to the WAI-ARIA APG pattern it implements, and a table of its keyboard interactions. With no APG pattern, say so and link the closest one, as Toast's page does; with none close, link the WAI-ARIA role, as Separator's does, or, for an element with no role, its HTML spec and the closest ARIA feature, as Kbd's does.
6. **Forms**: [form controls](components.md#form-controls) only. Covers `name`, `form`, `required`, `disabled`, `description`, `error` and reset.
7. **Theming**: the tokens it uses, with `<UsedTokens module="<folder>" />`, and how to override them.
8. **API**: `<Api module="<folder>" />`.

## Examples

- Each example is its own `.svelte` file in the page's `examples/` folder (SvelteKit ignores files not starting with `+`).
- Import the library only as `@dan-livingston/ui`, the package entry: never `#lib`, `$lib`, a relative path or a subpath, so copied code works in a reader's app. `vite.config.ts` and `tsconfig.json` alias the name to `src/lib`.
- An example may import helper modules from its own `examples/` folder, where the point is code that lives outside a component, as Toast's Toaster example calls its toaster from plain `.ts` files. The `?example` query reads and highlights each `.ts`, `.js` or `.svelte` module the example imports from that folder with its extension, and those they import from it in turn, and the Code tab shows each after the `.svelte` file, titled with its file name.
- Show an example with `<Example>` (Preview and Code tabs), importing it with the `?example` query, which highlights the source at build time, so a page ships no highlighter:

```svelte
<script>
	import Example from '../../../../site/Example.svelte';
	import * as basic from './examples/Basic.svelte?example';
</script>

<Example example={basic} label="Basic example" />
```

- Examples are type-checked, linted, and follow [styling.md](styling.md).
- Site styles in `src/site/site.css` live inside an `@scope` that stops at the children of `.example-preview` and `.component-card-demo`, so an example looks as it would in a reader's app; only inherited text styles on `:root` reach it. Put every new site rule inside that `@scope`.

## Site chrome

- Use the library's own components where they fit (Tabs for Preview and Code, a Tooltip on an icon-only button, a Select for the theme toggle); build the rest from native elements styled with tokens.
- Never add a library component for the site's own needs: a gap the site shows becomes its own component change.
- `src/site/site.css` may restyle a component's internals to fit one place in the layout, as the header does with the theme toggle's label. That's a layout choice, not a component gap; a layout test of the chrome, such as the theme toggle's, catches a component change that breaks it.
- Style the site with `--ui-*` tokens alone for color, space, radius and borders, so it doubles as a demo of the default theme. Review checks the token use; the style checks in `src/tests/tooling/` (`oklch()`, logical properties, motion) also cover `src/site`, `src/routes` and `src/demos`, but not which values are tokens.

## Generated references

Nothing generated is committed; two virtual modules read the library at dev and build time:

- **`virtual:docs/api`** reads `src/lib/index.ts`. For each component it lists the props its `<Name>Props` interface declares itself, with types, `$props()` defaults, `$bindable()` and `/** */` comments, then the element that takes every other attribute and the ones it leaves out. Other exports appear on the page of the folder that defines them. A folder with no component, such as `color-scheme`, puts its `<Api>` on the guide that covers it, such as Theming, rather than a page of its own. Write the props interface and its comments as [components.md](components.md#api) says and the reference follows.
- **`virtual:docs/tokens`** parses `src/lib/styles/tokens.css` for the [Tokens](<../../src/routes/(docs)/tokens/+page.md>) page, grouped by kind; color swatches are painted with the token itself under a forced `color-scheme`.

## Accessibility

The site meets the stories' bar. [`src/tests/site/routes.svelte.test.ts`](../../src/tests/site/routes.svelte.test.ts) renders every page in its layout, in light and dark OS schemes, in Chromium, Firefox and WebKit, and fails on any axe violation. Axe checks only what's rendered, so a state no page shows, such as an example's Code tab, goes unchecked.

## Done

A component is done only once it has a page. [`src/tests/tooling/docs-pages.test.ts`](../../src/tests/tooling/docs-pages.test.ts) fails when a component exported from `src/lib/index.ts` has no page, or an export appears in no page's API reference.
