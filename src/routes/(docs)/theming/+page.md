---
section: Guides
order: 1
---

<script>
	import { name } from '../../../../package.json';
	import Api from '../../../site/Api.svelte';
</script>

# Theming

Themes are token overrides: set `--ui-*` custom properties on `:root` for the whole app, or on an element for everything inside it.

## Override tokens

The components read every color, space, radius and border width from a token, so overriding one changes every component that uses it. The library declares its tokens under `:where(:root)`, with no specificity, so your rule wins whatever order the stylesheets load in, as long as it isn't inside an `@layer`: unlayered styles, the library's included, beat layered ones.

```css
:root {
	--ui-radius-md: 12px;
	--ui-space-3: 1rem;
}
```

The [token reference](../tokens/+page.md) lists every token with its default value, and each component's page lists the tokens it uses.

## Theme a subtree

A token set on an element applies to every component inside it, so one part of a page can look different:

```css
.brand {
	--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
}
```

Svelte's `--` props set a token on one component alone:

```svelte
<Button --ui-color-accent="light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165))">Save</Button>
```

## Light and dark values

Every color token holds a light and a dark value in `light-dark()`, which picks one by the `color-scheme` in effect where the component sits. Give an override both values too, since a plain color shows in both schemes:

```css
:root {
	--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
}
```

Pick values with the same contrast as the defaults: text tokens need 4.5:1 against `--ui-color-bg`, and the border, accent, success, warning and danger colors 3:1.

## Dark mode

No component sets `color-scheme`, so an app is light until it opts in. The same property turns native parts such as scrollbars and the caret dark, so they match the tokens.

```css
:root {
	color-scheme: light dark; /* follow the OS; `dark` forces it */
}
```

## Let people choose

To offer a choice of light, dark or the system's scheme, as this site's header does, use the color scheme functions. `createColorScheme()` holds the choice in state for every control and part of the app that reads it; setting its `choice` sets `color-scheme` on `:root` and saves it in `localStorage`, or forgets it for `system`. Call `restore()` once mounted to read the saved choice, since the server can't know it. `system` only follows the operating system once the app opts in with `color-scheme: light dark` on `:root`, as above; until then it shows light:

```svelte
<script lang="ts">
	import { onMount } from 'svelte';
	import { createColorScheme, isColorSchemeChoice, Select } from '{name}'; // [!eval ="{name}"]

	const scheme = createColorScheme();
	onMount(() => scheme.restore());
</script>

<Select
	label="Theme"
	options={[
		{ value: 'system', label: 'System' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	]}
	bind:value={
		() => scheme.choice,
		(next) => {
			if (isColorSchemeChoice(next)) scheme.choice = next;
		}
	}
/>
```

`restore()` only reads the choice: it leaves applying it to `colorSchemeScript`, which runs in the page's `<head>` before the first paint. Without it, a saved dark choice shows light, though the control says Dark. In SvelteKit, put a placeholder in `app.html`'s head, such as `%color-scheme-script%`, and fill it in from `src/hooks.server.ts`:

```ts
import type { Handle } from '@sveltejs/kit/hooks';
import { colorSchemeScript } from '{name}'; // [!eval ="{name}"]

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%color-scheme-script%', `<script>${colorSchemeScript}</script>`)
	});
```

<Api module="color-scheme" />

## Forced-dark subtrees

`color-scheme: dark` on an element makes just that subtree dark. Give it a dark background too, such as the background token itself, since a label sits on whatever is behind it:

```css
.dark-panel {
	color-scheme: dark;
	background: var(--ui-color-bg);
}
```
