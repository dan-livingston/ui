<!--
	A spinning ring that shows a task is under way, for as long as how far it has got is unknown. It
	is an indeterminate WAI-ARIA progressbar, for which the APG has no pattern:
	https://www.w3.org/TR/wai-aria-1.2/#progressbar. It otherwise follows the closest one, the meter
	pattern: https://www.w3.org/WAI/ARIA/apg/patterns/meter/

	Not a status live region: that would announce every spinner as it appears, noisily where
	several show at once, and stop exposing it as progress. As with ProgressBar, the consumer marks
	the loading region aria-busy and announces the outcome.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { describedBy as joinIds } from '../forms/described-by.js';
	import type { SpinnerProps } from './spinner.js';

	let {
		label,
		id: consumerId,
		'aria-labelledby': consumerLabelledby,
		class: className,
		ref = $bindable(),
		...rest
	}: SpinnerProps = $props();

	const generatedId = $props.id();
	const id = $derived(consumerId ?? generatedId);
	const labelId = $derived(`${id}-label`);
	const labelledby = $derived(joinIds(label !== undefined && labelId, consumerLabelledby));
</script>

<span
	{...rest}
	bind:this={ref}
	{id}
	class={['spinner', className]}
	role="progressbar"
	aria-valuenow={undefined}
	aria-valuemin={undefined}
	aria-valuemax={undefined}
	aria-valuetext={undefined}
	aria-labelledby={labelledby}
>
	<svg class="ring" viewBox="0 0 16 16" aria-hidden="true">
		<circle class="track" cx="8" cy="8" r="6.5" />
		<circle class="arc" cx="8" cy="8" r="6.5" pathLength="100" />
	</svg>
	{#if label !== undefined}
		<span id={labelId} class="label">{label}</span>
	{/if}
</span>

<style>
	:where(.spinner) {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
		color: var(--ui-color-fg);
	}

	:where(.ring) {
		flex: none;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke-width: 2;

		@media (prefers-reduced-motion: no-preference) {
			animation: spin 0.8s linear infinite;
		}
	}

	:where(.track) {
		stroke: color-mix(in oklch, var(--ui-color-accent) 20%, transparent);

		/* Only its color told the track from the arc, so it goes, leaving the arc to read alone. */
		@media (forced-colors: active) {
			visibility: hidden;
		}
	}

	/*
		A quarter of the ring, starting at the top. Without motion it holds still there, still a
		partial ring that reads as loading.
	*/
	:where(.arc) {
		stroke: var(--ui-color-accent);
		stroke-linecap: round;
		stroke-dasharray: 25 100;
		rotate: -90deg;
		transform-origin: center;

		@media (forced-colors: active) {
			stroke: Highlight;
		}
	}

	/*
		Clockwise in right-to-left text too: the ring points along no line, and spinners turn the
		same way in every script.
	*/
	@keyframes spin {
		to {
			rotate: 1turn;
		}
	}
</style>
