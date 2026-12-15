<!--
	Slides shown one at a time, with previous and next buttons, an optional tablist to pick a slide
	and optional automatic rotation, following the WAI-ARIA carousel pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/carousel/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusForOrientedKey } from '../list-navigation/focus-for-key.js';
	import {
		enabledItems,
		nextEnabledIndex,
		selectedIndex
	} from '../list-navigation/list-navigation.js';
	import type { CarouselProps, CarouselSlide } from './carousel.js';

	let {
		label,
		roleDescription,
		slideRoleDescription,
		slides,
		value = $bindable(),
		previousLabel,
		nextLabel,
		pickerLabel,
		rotation,
		slide,
		onchange,
		class: className,
		ref = $bindable(),
		onfocusin: consumerOnfocusin,
		onpointerenter: consumerOnpointerenter,
		onpointerleave: consumerOnpointerleave,
		...rest
	}: CarouselProps = $props();

	const id = $props.id();
	const slidesId = `${id}-slides`;
	const slideId = (index: number) => `${id}-slide-${index}`;
	const tabId = (index: number) => `${id}-tab-${index}`;

	let selected = $derived(selectedIndex(slides, value));
	let navigable = $derived(enabledItems(slides.length));

	// Stopped by the user, through the rotation control or by moving keyboard focus to anything in it.
	// Internal, not bindable: the carousel pattern gives this state to the rotation control.
	let stopped = $state(false);
	// Paused while the pointer is over the carousel, resuming once it leaves.
	let hovered = $state(false);
	let rotating = $derived(rotation !== undefined && !stopped);

	function select(item: CarouselSlide | undefined) {
		if (!item || item.value === slides[selected]?.value) return;
		value = item.value;
		onchange?.(value);
	}

	const step = (direction: 1 | -1) =>
		select(slides[nextEnabledIndex(navigable, selected, direction)]);

	$effect(() => {
		if (!rotation || !rotating || hovered) return;
		// Read so that each slide, however it was reached, gets the whole interval.
		void selected;
		const timer = setTimeout(() => step(1), rotation.interval);
		return () => clearTimeout(timer);
	});

	let slidesElement: HTMLDivElement | undefined = $state();

	function onfocusin(event: ElementEvent<FocusEvent, HTMLDivElement>) {
		const target = event.target as Element;
		// Focus a pointer gives a control, such as a click on Next, isn't keyboard focus: the hover
		// pause already covers it, and a click on the rotation control would otherwise undo itself.
		// Within a slide it stops rotation too, which would otherwise hide the slide holding focus.
		if (target.matches(':focus-visible') || slidesElement?.contains(target)) stopped = true;
	}

	function onpickerkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		const to = focusForOrientedKey(event, ':scope > [role="tab"]', navigable, 'horizontal');
		if (to !== undefined) select(slides[to]);
	}
</script>

<div
	{...rest}
	bind:this={ref}
	class={['carousel', className]}
	role="region"
	aria-roledescription={roleDescription}
	aria-label={label}
	onfocusin={composed(consumerOnfocusin, onfocusin)}
	onpointerenter={composed(consumerOnpointerenter, () => (hovered = true))}
	onpointerleave={composed(consumerOnpointerleave, () => (hovered = false))}
>
	<!-- Before the slides, so the rotation control comes first in the tab order, as the pattern asks. -->
	<div class="controls">
		{#if rotation}
			<button
				type="button"
				class="control"
				aria-label={rotating ? rotation.stopLabel : rotation.startLabel}
				aria-controls={slidesId}
				onclick={() => (stopped = rotating)}
			>
				<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
					{#if rotating}
						<path d="M5.5 3.5v9M10.5 3.5v9" />
					{:else}
						<path d="M5 3l8 5-8 5z" />
					{/if}
				</svg>
			</button>
		{/if}
		<button
			type="button"
			class="control"
			aria-label={previousLabel}
			aria-controls={slidesId}
			onclick={() => step(-1)}
		>
			<svg class="icon inline" viewBox="0 0 16 16" aria-hidden="true">
				<path d="M10 3 5 8l5 5" />
			</svg>
		</button>
		{#if pickerLabel}
			<!-- The tabs take focus, one at a time, not the tablist that holds them. -->
			<!-- svelte-ignore a11y_interactive_supports_focus -->
			<div role="tablist" aria-label={pickerLabel} onkeydown={onpickerkeydown}>
				{#each slides as item, index (item.value)}
					<button
						id={tabId(index)}
						type="button"
						role="tab"
						aria-label={item.label}
						aria-selected={index === selected}
						aria-controls={slideId(index)}
						tabindex={index === selected ? 0 : -1}
						onclick={() => select(item)}
					>
						<span class="dot"></span>
					</button>
				{/each}
			</div>
		{/if}
		<button
			type="button"
			class="control"
			aria-label={nextLabel}
			aria-controls={slidesId}
			onclick={() => step(1)}
		>
			<svg class="icon inline" viewBox="0 0 16 16" aria-hidden="true">
				<path d="M6 3l5 5-5 5" />
			</svg>
		</button>
	</div>

	<!-- Announces a slide the user picks, but not each one rotation brings. -->
	<div
		bind:this={slidesElement}
		id={slidesId}
		class="slides"
		aria-live={rotating ? 'off' : 'polite'}
		aria-atomic="false"
	>
		{#each slides as item, index (item.value)}
			<div
				id={slideId(index)}
				class="slide"
				role={pickerLabel ? 'tabpanel' : 'group'}
				aria-roledescription={pickerLabel ? undefined : slideRoleDescription}
				aria-label={pickerLabel ? undefined : item.label}
				aria-labelledby={pickerLabel ? tabId(index) : undefined}
				hidden={index !== selected}
			>
				{@render slide(item)}
			</div>
		{/each}
	</div>
</div>

<style>
	:where(.carousel) {
		display: grid;
		gap: var(--ui-space-2);
		color: var(--ui-color-fg);
		font: inherit;
	}

	/*
		Every slide shares one cell, so the carousel keeps the height of the tallest. The first row
		puts the slides above the controls, which come first in the DOM.
	*/
	:where(.slides) {
		display: grid;
		grid-row: 1;
	}

	:where(.slide) {
		display: block;
		grid-area: 1 / 1;
		min-inline-size: 0;

		@media (prefers-reduced-motion: no-preference) {
			transition:
				opacity 300ms ease-out,
				visibility 300ms;
		}
	}

	/* Hidden slides keep their space, so the carousel doesn't jump as they change. */
	:where(.slide[hidden]) {
		visibility: hidden;
		opacity: 0;
	}

	:where(.controls) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
	}

	:where(.control) {
		padding: var(--ui-space-2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		background: var(--ui-color-bg);
	}

	/* Wider than the dot it holds, so it meets the 24px minimum target size. */
	:where([role='tab']) {
		padding: var(--ui-space-2);
		border: none;
		background: transparent;
	}

	:where(.control, [role='tab']) {
		display: inline-grid;
		place-items: center;
		border-radius: var(--ui-radius-md);
		color: var(--ui-color-fg);
		font: inherit;
		cursor: pointer;

		&:where(:hover) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}
	}

	:where(.icon) {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}

	/* The previous and next chevrons point along the line, so they turn round in right-to-left text. */
	:where(.inline:dir(rtl)) {
		scale: -1 1;
	}

	:where([role='tablist']) {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
	}

	:where(.dot) {
		inline-size: var(--ui-space-3);
		block-size: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: 50%;
	}

	:where([aria-selected='true'] > .dot) {
		border-color: var(--ui-color-accent);
		background: var(--ui-color-accent);

		@media (forced-colors: active) {
			border-color: SelectedItem;
			background: SelectedItem;
		}
	}
</style>
