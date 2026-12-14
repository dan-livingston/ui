<!--
	A graphical display of a numeric value within a known range, following the WAI-ARIA meter
	pattern: https://www.w3.org/WAI/ARIA/apg/patterns/meter/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { describedBy as joinIds } from '../forms/described-by.js';
	import { displayRange } from '../range/range.js';
	import type { MeterProps } from './meter.js';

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
	}: MeterProps = $props();

	const generatedId = $props.id();
	const id = $derived(consumerId ?? generatedId);
	const labelId = $derived(`${id}-label`);
	const range = $derived(displayRange(value, min, max));
	const labelledby = $derived(joinIds(label !== undefined && labelId, consumerLabelledby));
</script>

<div
	{...rest}
	bind:this={ref}
	{id}
	class={['meter', className]}
	role="meter"
	aria-valuenow={range.value}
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
		<div class="fill" style:inline-size="{range.fraction * 100}%"></div>
	</div>
</div>

<style>
	:where(.meter) {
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
</style>
