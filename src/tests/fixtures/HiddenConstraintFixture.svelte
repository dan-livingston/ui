<!--
	The hidden constraint beside a button it hands focus to, showing the message it reports, with
	plain props, so a server render driven from the browser, where props must be serializable, can
	give them.
-->
<script lang="ts">
	import HiddenConstraint from '#lib/forms/HiddenConstraint.svelte';

	let {
		value = '',
		form,
		disabled = false
	}: { value?: string; form?: string; disabled?: boolean } = $props();

	let button: HTMLButtonElement | undefined = $state();
	let message: string | undefined = $state();
</script>

<div style="position: relative">
	<button bind:this={button} type="button">Fruit</button>
	<HiddenConstraint
		{value}
		{form}
		{disabled}
		focus={() => button?.focus()}
		onmessage={(next: string) => (message = next)}
	/>
</div>
{#if message}
	<p>{message}</p>
{/if}
