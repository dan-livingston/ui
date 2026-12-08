<!-- An anchor and a popup made with createPopup(), for testing the popup module on its own. -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { createPopup, type PopupTargetOptions } from '#lib/popup/create-popup.js';

	let {
		id = 'fixture',
		frame = '',
		dir,
		children,
		...options
	}: PopupTargetOptions & {
		id?: string;
		frame?: string;
		dir?: 'ltr' | 'rtl';
		children?: Snippet;
	} = $props();

	const popup = createPopup(untrack(() => id));
</script>

<div class="frame" style={frame} {dir}>
	<button type="button" {...popup.anchor}>Anchor {id}</button>
	<div role="dialog" aria-label="Popup {id}" {...popup.target(options)}>
		{#if children}{@render children()}{:else}Popup{/if}
	</div>
</div>

<style>
	button {
		width: 8rem;
		height: 2.5rem;
	}
</style>
