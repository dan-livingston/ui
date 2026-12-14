<!--
	A bar that shows how far a task has got, with the WAI-ARIA progressbar role, for which the APG has
	no pattern: https://www.w3.org/TR/wai-aria-1.2/#progressbar. It otherwise follows the closest one,
	the meter pattern: https://www.w3.org/WAI/ARIA/apg/patterns/meter/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { describedBy as joinIds } from '../forms/described-by.js';
	import { displayRange } from '../range/range.js';
	import type { ProgressBarProps } from './progress-bar.js';

	let {
		value,
		min = 0,
		max = 100,
		label,
		valueText,
		id: consumerId,
		'aria-labelledby': consumerLabelledby,
		class: className,
		ref = $bindable(),
		...rest
	}: ProgressBarProps = $props();

	const generatedId = $props.id();
	const id = $derived(consumerId ?? generatedId);
	const labelId = $derived(`${id}-label`);
	// As with a native <progress>, a value that isn't a number leaves the progress unknown.
	const determinate = $derived(Number.isFinite(value));
	const range = $derived(displayRange(value ?? min, min, max));
	const labelledby = $derived(joinIds(label !== undefined && labelId, consumerLabelledby));
</script>

<div
	{...rest}
	bind:this={ref}
	{id}
	class={['progress-bar', className]}
	role="progressbar"
	aria-valuenow={determinate ? range.value : undefined}
	aria-valuemin={range.min}
	aria-valuemax={range.max}
	aria-valuetext={valueText}
	aria-labelledby={labelledby}
>
	{#if label !== undefined}
		<span id={labelId} class="label">{label}</span>
	{/if}
	{#if valueText !== undefined}
		<span class="value">{valueText}</span>
	{/if}
	<div class="track">
		{#if determinate}
			<div class="fill" style:inline-size="{range.fraction * 100}%"></div>
		{:else}
			<div class="fill indeterminate"></div>
		{/if}
	</div>
</div>

<style>
	:where(.progress-bar) {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--ui-space-1) var(--ui-space-2);
		color: var(--ui-color-fg);
	}

	:where(.value) {
		grid-column: 2;
		color: var(--ui-color-fg-muted);
		font-variant-numeric: tabular-nums;
	}

	:where(.track) {
		grid-column: 1 / -1;
		block-size: var(--ui-space-2);
		overflow: hidden;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-bg);
	}

	:where(.fill) {
		block-size: 100%;
		background: var(--ui-color-accent);

		@media (forced-colors: active) {
			background: Highlight;
		}
	}

	/*
		A segment in the middle of the track, so that without motion it can't be read as a fill
		from the start. With motion, it sweeps from beyond the start to beyond the end.
	*/
	:where(.indeterminate) {
		inline-size: 40%;
		margin-inline-start: 30%;

		@media (prefers-reduced-motion: no-preference) {
			animation: sweep 1.5s ease-in-out infinite;
		}
	}

	@keyframes sweep {
		from {
			margin-inline-start: -40%;
		}

		to {
			margin-inline-start: 100%;
		}
	}
</style>
