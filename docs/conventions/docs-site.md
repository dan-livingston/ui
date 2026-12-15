# Docs site

The docs site is for people who use the library: installing it, using each component, theming it, and its API. It lives in `src/routes`, built with SvelteKit, mdsvex and `adapter-static`, and is deployed to GitHub Pages on every push to `main`. Storybook stays an internal workbench and test harness: the site never embeds or imports stories. Contributor docs, like this file, stay in `docs/`.

```
src/routes/components/tabs/+page.md               the component's page
src/routes/components/tabs/examples/Basic.svelte  one example
src/site/                                          layout pieces, page templates, Example, Api
src/site/vite/                                     the ?example plugin and the generated references
src/tests/site/                                    their tests
```

## Pages

- Each page is a `+page.md` file. It appears in the sidebar just by existing: there is no nav manifest. Its title is its `#` heading, and its frontmatter gives its `section` (`Getting started`, `Guides` or `Components`) and, optionally, an `order`. Pages with an `order` come first in their section; the rest are listed alphabetically. A page with no section fails the build. The one exception is the landing page, `src/routes/+page.md`, which has no section and isn't in the sidebar: the site name links to it.
- Link to another page by its file, relative to yours: `[the API](../tabs/+page.md#api)`. mdsvex turns it into the route and adds the base path, so never write `/ui`. A link to a page or heading that doesn't exist fails the build.
- Write the package name, in install commands and imports, from `package.json`, never by hand: import `name` from it in the page's script, and mark the fence's `{name}` live with `[!eval ="{name}"]`.

````md
```js
import { Tabs } from '{name}'; // [!eval ="{name}"]
```
````

### Component pages

A component's page is `src/routes/components/<kebab-name>/+page.md`, and uses the component template. Its sections, in this order:

1. **Title and summary**: the `#` heading is the component's name, and the paragraph under it says what it is in one line.
2. **Hero example**: the most common use, live, in `examples/Basic.svelte`. The landing page shows it on the component's card. It shows the component alone: its markup is nothing but library components, with no wrapper or text around them, such as a readout of the value. A component that opens from a trigger, such as Dialog, has its trigger Button beside it. `src/tests/tooling/docs-pages.test.ts` enforces this.
3. **Import**: the `import` line for the component.
4. **Usage**: one example for each customization point: each optional snippet, the states, theming a subtree, and right to left where the component's layout has start and end sides. Text that lines up with the start side, as every component's does, doesn't count: Command, whose padding is the same on both sides and which has nothing at one end, has no right-to-left example. A required snippet, such as Tabs' `panel`, is in every example, so the hero shows it; it gets its own example only when its content can be more than text, such as an icon that must stay out of the accessible name, as Disclosure's `summary` does. A customization point the hero already shows, such as Dialog's `open`, which no dialog can be shown without, or Command's groups, needs no second example: its subsection describes it and leans on the hero. A customization point that can't be shown live without failing the page's own accessibility check, such as Sidebar's `landmark="complementary"`, whose `<aside>` mustn't sit inside the page's `main`, gets a code block in its subsection instead.
5. **Accessibility**: the WAI-ARIA APG pattern it implements, linked, and a table of its keyboard interactions. Where the APG has no pattern for the component, say so and link the closest one it follows, as Toast's page does, and Pagination's with the landmarks pattern. Where no pattern is even close, link the WAI-ARIA role the component implements, as Separator's page does.
6. **Forms**: only for [form controls](components.md#form-controls). Covers `name`, `form`, `required`, `disabled`, `description`, `error` and reset.
7. **Theming**: the tokens it uses, with `<UsedTokens module="<folder>" />`, and how to override them.
8. **API**: `<Api module="<folder>" />`.

## Examples

- Each example is its own `.svelte` file in the page's `examples/` folder. SvelteKit ignores files that don't start with `+`.
- Import the library only by its published name, `@dan-livingston/ui`: the package entry, never `#lib`, `$lib`, a relative path or a subpath, so the code a reader copies works in their app. `vite.config.ts` and `tsconfig.json` alias the name to `src/lib`.
- Show an example with `<Example>`, which puts it in Preview and Code tabs. Import it with the `?example` query, which gives the component, its source, and the source highlighted at build time, so a page ships no highlighter:

```svelte
<script>
	import Example from '../../../site/Example.svelte';
	import * as basic from './examples/Basic.svelte?example';
</script>

<Example example={basic} label="Basic example" />
```

- Examples are type-checked and linted like any other source file, and follow [styling.md](styling.md): tokens, `oklch()` and logical properties.
- The site's styles in `src/site/site.css` stop at an example's own markup, inside an `@scope` that ends at the children of `.example-preview` and `.component-card-demo`, so an example looks as it would in a reader's app. Only the inherited text styles on `:root` reach it. Put any new site rule inside that `@scope`.

## Site chrome

- Use the library's own components where they fit, such as Tabs for an example's Preview and Code, a Tooltip on an icon-only button, a Disclosure for the sidebar's menu and a page's narrow-screen contents, and a Select for the theme toggle. Build anything else from native elements styled with tokens.
- Never add a library component for the site's own needs. A gap the site shows becomes its own component change.
- Site chrome may restyle a component's internal elements in `src/site/site.css` to fit its layout, as the header does to set the theme toggle's label beside its control. That's a layout choice for one place, not a gap; a test of the chrome's layout, such as the theme toggle's, catches a component change that breaks it.
- Style the site with `--ui-*` tokens alone for color, space, radius and borders, in `src/site/site.css`, so the site doubles as a demo of the default theme. Review checks that; the style checks in `src/tests/tooling/` (`oklch()` colors, logical properties, motion) cover `src/site` and `src/routes` too, but not which values are tokens.

## Generated references

Nothing generated is committed. Two virtual modules read the library at dev and build time, and the dev server regenerates them when their sources change:

- **`virtual:docs/api`** reads `src/lib/index.ts` with the TypeScript compiler. For each component it lists the props its `<Name>Props` interface declares itself, with their types, the defaults and `$bindable()` from the component's `$props()`, and their `/** */` comments, then names the element that takes every other attribute and the ones it leaves out. Every other export is documented on the page of the folder that defines it. So write the props interface and its comments as [components.md](components.md#api) says, and the reference follows.
- **`virtual:docs/tokens`** parses `src/lib/styles/tokens.css` for the [Tokens](../../src/routes/tokens/+page.md) page, grouped by kind. Color swatches are painted with the token itself under a forced `color-scheme`.

## Accessibility

The site meets the bar the stories set. [`src/tests/site/routes.svelte.test.ts`](../../src/tests/site/routes.svelte.test.ts) renders every page in its layout, with the OS color scheme emulated as light and as dark, in Chromium, Firefox and WebKit, and fails on any axe violation. Axe checks only what's rendered, so a state no page shows, such as an example's Code tab, isn't checked.

## Done

A component counts as done only once it has a page. [`src/tests/tooling/docs-pages.test.ts`](../../src/tests/tooling/docs-pages.test.ts) fails when a component exported from `src/lib/index.ts` has no page, and when an export appears on no page's API reference.
