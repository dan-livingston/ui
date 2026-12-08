<script>
	import { resolve } from '$app/paths';
	import { name } from '../../package.json';
	import Button from './components/button/examples/Basic.svelte';
	import Combobox from './components/combobox/examples/Basic.svelte';
	import Tabs from './components/tabs/examples/Basic.svelte';
	import Tooltip from './components/tooltip/examples/Basic.svelte';

	const cards = [
		{ title: 'Button', route: '/components/button', demo: Button },
		{ title: 'Combobox', route: '/components/combobox', demo: Combobox },
		{ title: 'Tabs', route: '/components/tabs', demo: Tabs },
		{ title: 'Tooltip', route: '/components/tooltip', demo: Tooltip }
	];
</script>

# {name}

Accessible Svelte 5 components that follow the WAI-ARIA patterns, theme with plain CSS custom properties, and build on what browsers now do natively, such as the top layer and CSS anchor positioning.

```sh
pnpm add {name} # [!eval ="{name}"]
```

Start with [Getting started](./getting-started/+page.md), or see how to make the components your own in [Theming](./theming/+page.md).

## Components

<div class="component-grid">
	{#each cards as card (card.route)}
		<section class="component-card" aria-labelledby="card-{card.title}">
			<h3 id="card-{card.title}"><a href="{resolve(card.route)}">{card.title}</a></h3>
			<div class="component-card-demo"><card.demo /></div>
		</section>
	{/each}
</div>
