---
section: Getting started
---

<script>
	import { name, peerDependencies } from '../../../../package.json';
</script>

# Getting started

Install the package, import a component, and opt in to dark mode if your app has one.

## Install

The components are Svelte 5 components, shipped as source for your app's Svelte to compile. Install the package with your package manager:

```sh title="pnpm"
pnpm add {name} # [!eval ="{name}"]
```

```sh title="npm"
npm install {name} # [!eval ="{name}"]
```

Svelte is a peer dependency: your app provides it. The package needs Svelte {peerDependencies.svelte}.

## Import a component

Import components by name from the package's entry:

```svelte
<script>
	import { Button } from '{name}'; // [!eval ="{name}"]
</script>

<Button onclick={() => alert('Saved')}>Save</Button>
```

Every component works with SvelteKit's server rendering and hydrates without warnings.

## Tokens load on their own

The components are styled with design tokens: CSS custom properties named `--ui-*`. Each component imports the stylesheet that defines them, so there is nothing else to import. The stylesheet is also exported on its own, for pages that use the tokens without a component:

```js
import '{name}/tokens.css'; // [!eval ="{name}"]
```

See [Theming](../theming/+page.md) to override them, and [Tokens](../tokens/+page.md) for every one.

## Dark mode

Components are light until your app opts in to dark mode with the CSS `color-scheme` property. To follow the operating system's setting, set it on `:root`:

```css
:root {
	color-scheme: light dark;
}
```

`color-scheme: dark` forces dark instead. [Dark mode](../theming/+page.md#dark-mode) in the theming guide covers dark subtrees.
