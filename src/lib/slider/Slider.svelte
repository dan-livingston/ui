<!--
	A thumb the user moves along a track to pick a value from a range, following the WAI-ARIA slider
	pattern: https://www.w3.org/WAI/ARIA/apg/patterns/slider/
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { fractionOf } from '../range/range.js';
	import {
		defaultPageStep,
		fractionAtPoint,
		sliderRange,
		snap,
		valueAt,
		valueForKey,
		type SliderProps
	} from './slider.js';

	let {
		label,
		value = $bindable(),
		min = 0,
		max = 100,
		step = 1,
		pageStep,
		orientation = 'horizontal',
		valueText,
		name,
		form,
		description,
		error,
		disabled = false,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		'aria-labelledby': consumerLabelledby,
		onkeydown: consumerOnkeydown,
		...rest
	}: SliderProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const { description: descriptionId, error: errorId } = fieldIds(id);

	let thumbId = $derived(idProp ?? `${id}-thumb`);
	let labelledBy = $derived(joinIds(labelId, consumerLabelledby));
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	let range = $derived(sliderRange(min, max, step));
	let current = $derived(snap(value ?? NaN, range));
	let percent = $derived(`${fractionOf(current, range) * 100}%`);
	let shownText = $derived(valueText?.(current));
	let vertical = $derived(orientation === 'vertical');

	const initialValue = untrack(() => current);
	let track: HTMLDivElement | undefined = $state();

	function commit(next: number) {
		if (next === current) return;
		value = next;
		onchange?.(next);
	}

	const direction = () => (ref ? getComputedStyle(ref).direction : 'ltr');

	function onkeydown(event: KeyboardEvent) {
		if (disabled) return;
		const next = valueForKey(event.key, current, {
			range,
			pageStep: pageStep ?? defaultPageStep(range),
			orientation,
			direction: direction()
		});
		if (next === undefined) return;
		event.preventDefault();
		commit(next);
	}

	function moveTo(event: PointerEvent) {
		if (!track) return;
		const box = track.getBoundingClientRect();
		// Measured inside the border, where the fill and thumb are positioned.
		const left = box.left + track.clientLeft;
		const top = box.top + track.clientTop;
		const inner = { left, top, right: left + track.clientWidth, bottom: top + track.clientHeight };
		const fraction = fractionAtPoint(event.clientX, event.clientY, inner, orientation, direction());
		commit(valueAt(fraction, range));
	}

	// The whole control takes the pointer, so a press beside the thin track still lands.
	function onpointerdown(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		// A consumer handler on the thumb runs first, and can prevent the drag.
		if (disabled || event.defaultPrevented || event.button !== 0) return;
		// The press's own focus change would move focus off the thumb, and a drag would select text,
		// so cancel both and focus the thumb by hand.
		event.preventDefault();
		ref?.focus();
		event.currentTarget.setPointerCapture(event.pointerId);
		moveTo(event);
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (event.currentTarget.hasPointerCapture(event.pointerId)) moveTo(event);
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		input.value = String(current);
	});
</script>

<div class={['slider', orientation, className]} {style}>
	<span id={labelId} class="label">{label}</span>
	{#if shownText !== undefined}
		<span class="value">{shownText}</span>
	{/if}

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<!--
		The thumb inside carries the slider role and takes the keyboard; the pointer handlers here only
		let a press or drag anywhere along the track move it, so the wrapper needs no role of its own.
	-->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class={['control', { disabled }]} {onpointerdown} {onpointermove}>
		<div class="track" bind:this={track}>
			<div
				class="fill"
				style:inline-size={vertical ? null : percent}
				style:block-size={vertical ? percent : null}
			></div>
			<div
				{...rest}
				bind:this={ref}
				id={thumbId}
				class="thumb"
				role="slider"
				tabindex={disabled ? undefined : 0}
				aria-valuenow={current}
				aria-valuemin={range.min}
				aria-valuemax={range.max}
				aria-valuetext={shownText}
				aria-orientation={orientation}
				aria-labelledby={labelledBy}
				aria-describedby={describedBy}
				aria-disabled={disabled ? 'true' : undefined}
				aria-invalid={error ? 'true' : undefined}
				style:inset-inline-start={vertical ? null : percent}
				style:inset-block-end={vertical ? percent : null}
				onkeydown={composed(consumerOnkeydown, onkeydown)}
			></div>
		</div>
	</div>
	<input type="hidden" {name} {form} value={String(current)} {disabled} {@attach restore} />

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.slider) {
		display: inline-grid;
		grid-template-columns: 1fr auto;
		gap: var(--ui-space-1) var(--ui-space-2);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.horizontal) {
		min-inline-size: var(--ui-field-min-inline-size);
	}

	:where(.value) {
		grid-column: 2;
		color: var(--ui-color-fg-muted);
		font-variant-numeric: tabular-nums;
	}

	:where(.description, .control, .error) {
		grid-column: 1 / -1;
	}

	:where(.description, .error) {
		margin: 0;
	}

	:where(.description) {
		color: var(--ui-color-fg-muted);
	}

	:where(.error) {
		color: var(--ui-color-danger);
	}

	:where(.control) {
		/* Room for half the thumb past each end of the track, and the thumb's full thickness. */
		padding: calc(var(--ui-space-4) / 2);
		touch-action: none;
		cursor: pointer;

		&:where(.disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where(.vertical .control) {
		justify-self: start;
		block-size: var(--slider-block-size, 10rem);
	}

	:where(.track) {
		position: relative;
		box-sizing: border-box;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-bg);
	}

	:where(.horizontal .track) {
		block-size: var(--ui-space-2);
	}

	:where(.vertical .track) {
		inline-size: var(--ui-space-2);
		block-size: 100%;
	}

	:where(.track:has(> [aria-invalid='true'])) {
		border-color: var(--ui-color-danger);
	}

	:where(.fill) {
		position: absolute;
		border-radius: inherit;
		background: var(--ui-color-accent);

		@media (forced-colors: active) {
			background: Highlight;
		}
	}

	:where(.horizontal .fill) {
		inset-block: 0;
		inset-inline-start: 0;
	}

	:where(.vertical .fill) {
		inset-inline: 0;
		inset-block-end: 0;
	}

	:where(.thumb) {
		position: absolute;
		box-sizing: border-box;
		inline-size: var(--ui-space-4);
		block-size: var(--ui-space-4);
		border: calc(var(--ui-border-width) * 2) solid var(--ui-color-accent);
		border-radius: 50%;
		background: var(--ui-color-bg);

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}
	}

	/* Negative margins centre the thumb on its position, without a sideways translate. */
	:where(.horizontal .thumb) {
		inset-block-start: 50%;
		margin-block-start: calc(var(--ui-space-4) / -2);
		margin-inline-start: calc(var(--ui-space-4) / -2);
	}

	:where(.vertical .thumb) {
		inset-inline-start: 50%;
		margin-inline-start: calc(var(--ui-space-4) / -2);
		margin-block-end: calc(var(--ui-space-4) / -2);
	}
</style>
