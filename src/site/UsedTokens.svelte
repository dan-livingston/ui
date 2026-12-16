<!-- The design tokens a component's styles read, from the generated API reference. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import api from 'virtual:docs/api';

	/** The component's folder in `src/lib`, such as `tabs`. */
	let { module }: { module: string } = $props();

	let tokens = $derived(api[module].components.flatMap((component) => component.tokens));
</script>

<ul class="token-list">
	{#each tokens as token (token)}
		<li><a href="{resolve('/(docs)/tokens')}#{token.slice(2)}"><code>{token}</code></a></li>
	{/each}
</ul>
