<!--
	An important, usually time-sensitive message that screen readers announce without moving focus,
	following the WAI-ARIA alert pattern: https://www.w3.org/WAI/ARIA/apg/patterns/alert/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import type { AlertProps } from './alert.js';

	let { children, class: className, ref = $bindable(), ...rest }: AlertProps = $props();
</script>

<div {...rest} bind:this={ref} class={['alert', className]} role="alert">
	{@render children()}
</div>

<style>
	:where(.alert) {
		padding-block: var(--ui-space-3);
		padding-inline: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-accent);
		border-radius: var(--ui-radius-md);
		background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		color: var(--ui-color-fg);

		@media (forced-colors: active) {
			border-color: CanvasText;
		}

		/*
			An empty alert stays rendered rather than hidden, so it's already a live region when its
			message arrives: screen readers announce content added to one more reliably than a new one.
		*/
		&:where(:empty) {
			padding: 0;
			border: none;
		}
	}
</style>
