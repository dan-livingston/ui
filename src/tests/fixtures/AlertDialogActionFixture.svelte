<!--
	An alert dialog whose Delete action removes the button that opened it, then moves focus to the
	list it came from, as the docs page tells consumers to.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { AlertDialog, Button } from '#lib';

	let open = $state(false);
	let deleted = $state(false);
	let list = $state<HTMLElement>();

	async function remove() {
		deleted = true;
		open = false;
		await tick();
		list?.focus();
	}
</script>

<div bind:this={list} tabindex="-1" aria-label="Files" role="region">
	{#if !deleted}
		<Button onclick={() => (open = true)}>Delete file</Button>
	{/if}
</div>
<AlertDialog bind:open description="This cannot be undone." cancelLabel="Keep">
	{#snippet heading()}
		Delete file
	{/snippet}
	{#snippet actions()}
		<Button onclick={remove}>Delete</Button>
	{/snippet}
</AlertDialog>
