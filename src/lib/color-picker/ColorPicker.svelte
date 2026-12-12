<!--
	An area for saturation and brightness, a hue slider and a hex text field that together pick a
	color. The APG has no color picker pattern; the area and the hue each follow the WAI-ARIA slider
	pattern, https://www.w3.org/WAI/ARIA/apg/patterns/slider/, the area as one slider that moves on
	both axes, announcing both in its value text. Its `aria-valuenow` is the saturation, so assistive
	technology that adjusts a slider without keys, such as a mobile screen reader's swipes, reaches
	only that axis; the hex field takes any color, so it stays one slider rather than two tab stops.
	The three controls form a group, as the WAI-ARIA group role describes for related fields:
	https://www.w3.org/TR/wai-aria-1.2/#group

	The hex field takes a color typed as three or six hex digits when the user leaves it or presses
	Enter; other text reverts.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { innerBox, isDragging, startDrag } from '../events/pointer-drag.js';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { fractionOf } from '../range/range.js';
	import {
		defaultPageStep,
		fractionAtPoint,
		sliderRange,
		valueAt,
		valueForKey
	} from '../slider/slider.js';
	import {
		areaForKey,
		defaultColor,
		hexOf,
		hsvOf,
		oklchOf,
		parseHex,
		pureHue,
		type ColorPickerProps,
		type Hsv
	} from './color-picker.js';

	let {
		label,
		areaLabel,
		hueLabel,
		hexLabel,
		areaValueText,
		hueValueText,
		value = $bindable(),
		name,
		form,
		description,
		error,
		disabled = false,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		'aria-labelledby': consumerLabelledby,
		'aria-describedby': consumerDescribedBy,
		...rest
	}: ColorPickerProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const hexId = `${id}-hex`;
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const hueRange = sliderRange(0, 360, 1);
	const percentRange = sliderRange(0, 100, 1);

	let labelledBy = $derived(joinIds(labelId, consumerLabelledby));
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));
	let invalid = $derived(error ? ('true' as const) : undefined);

	let current = $derived(parseHex(value) ?? defaultColor);
	const initialValue = untrack(() => current);

	/**
	 * The last position the user moved to, kept while it still names the value, since the value
	 * alone loses the hue of a gray and the saturation of black.
	 */
	let held: Hsv | undefined = $state();
	let hsv = $derived(held && hexOf(held) === current ? held : hsvOf(current, held));

	let saturation = $derived(Math.round(hsv.saturation));
	let brightness = $derived(Math.round(hsv.brightness));
	let hue = $derived(Math.round(hsv.hue));

	let area: HTMLDivElement | undefined = $state();
	let areaThumb: HTMLDivElement | undefined = $state();
	let hueTrack: HTMLDivElement | undefined = $state();
	let hueThumb: HTMLDivElement | undefined = $state();

	function commit(next: string) {
		if (next === current) return;
		value = next;
		onchange?.(next);
	}

	function move(next: Hsv) {
		held = next;
		commit(hexOf(next));
	}

	const direction = () => (ref ? getComputedStyle(ref).direction : 'ltr');

	function moveArea(event: PointerEvent) {
		if (!area) return;
		const box = innerBox(area);
		const along = (orientation: 'horizontal' | 'vertical') =>
			valueAt(
				fractionAtPoint(event.clientX, event.clientY, box, orientation, direction()),
				percentRange
			);
		move({ hue: hsv.hue, saturation: along('horizontal'), brightness: along('vertical') });
	}

	function moveHue(event: PointerEvent) {
		if (!hueTrack) return;
		const fraction = fractionAtPoint(
			event.clientX,
			event.clientY,
			innerBox(hueTrack),
			'horizontal',
			direction()
		);
		move({ ...hsv, hue: valueAt(fraction, hueRange) });
	}

	function onareapointerdown(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (disabled || !startDrag(event, areaThumb)) return;
		moveArea(event);
	}

	function onareapointermove(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (isDragging(event)) moveArea(event);
	}

	function onhuepointerdown(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (disabled || !startDrag(event, hueThumb)) return;
		moveHue(event);
	}

	function onhuepointermove(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (isDragging(event)) moveHue(event);
	}

	function onareakeydown(event: KeyboardEvent) {
		if (disabled) return;
		const next = areaForKey(event.key, hsv, direction());
		if (!next) return;
		event.preventDefault();
		move(next);
	}

	function onhuekeydown(event: KeyboardEvent) {
		if (disabled) return;
		const next = valueForKey(event.key, hue, {
			range: hueRange,
			pageStep: defaultPageStep(hueRange),
			orientation: 'horizontal',
			direction: direction()
		});
		if (next === undefined) return;
		event.preventDefault();
		move({ ...hsv, hue: next });
	}

	/** Takes the hex field's text as the color, or puts the color back in it when the text names none. */
	function applyHex(input: HTMLInputElement) {
		const typed = parseHex(input.value);
		if (typed && typed !== current) {
			held = hsvOf(typed, hsv);
			commit(typed);
		}
		input.value = typed ?? current;
	}

	function onhexkeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		// Enter submits the form only once the field shows the value.
		if (event.key !== 'Enter' || event.currentTarget.value === current) return;
		event.preventDefault();
		applyHex(event.currentTarget);
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		// The form reset the field to its default text, which needn't match the value.
		input.value = initialValue;
	});
</script>

<div class={['color-picker', className]} {style}>
	<div id={labelId} class="label">{label}</div>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div
		{...rest}
		bind:this={ref}
		class={['control', { disabled }]}
		role="group"
		aria-labelledby={labelledBy}
	>
		<!--
			The thumb inside carries the slider role and takes the keyboard; the pointer handlers here
			only let a press or drag anywhere in the area move it, so the area needs no role of its own.
		-->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			bind:this={area}
			class="area"
			style:background-color={oklchOf(pureHue(hsv.hue))}
			onpointerdown={onareapointerdown}
			onpointermove={onareapointermove}
		>
			<div
				bind:this={areaThumb}
				class="thumb"
				role="slider"
				tabindex={disabled ? undefined : 0}
				aria-label={areaLabel}
				aria-valuenow={saturation}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuetext={areaValueText(saturation, brightness)}
				aria-describedby={describedBy}
				aria-disabled={disabled ? 'true' : undefined}
				aria-invalid={invalid}
				style:inset-inline-start="{saturation}%"
				style:inset-block-end="{brightness}%"
				style:background-color={oklchOf(current)}
				onkeydown={onareakeydown}
			></div>
		</div>

		<!--
			Likewise the hue thumb carries the slider role; the handlers here let a press or drag
			anywhere along the track, or just past its ends, move it.
		-->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="hue" onpointerdown={onhuepointerdown} onpointermove={onhuepointermove}>
			<div bind:this={hueTrack} class="hue-track">
				<div
					bind:this={hueThumb}
					class="thumb"
					role="slider"
					tabindex={disabled ? undefined : 0}
					aria-label={hueLabel}
					aria-valuenow={hue}
					aria-valuemin={hueRange.min}
					aria-valuemax={hueRange.max}
					aria-valuetext={hueValueText(hue)}
					aria-orientation="horizontal"
					aria-describedby={describedBy}
					aria-disabled={disabled ? 'true' : undefined}
					aria-invalid={invalid}
					style:inset-inline-start="{fractionOf(hue, hueRange) * 100}%"
					style:background-color={oklchOf(pureHue(hue))}
					onkeydown={onhuekeydown}
				></div>
			</div>
		</div>

		<div class="field">
			<div class="swatch" style:background-color={oklchOf(current)}></div>
			<label for={hexId}>{hexLabel}</label>
			<input
				id={hexId}
				type="text"
				autocomplete="off"
				spellcheck="false"
				aria-describedby={describedBy}
				aria-invalid={invalid}
				{form}
				{disabled}
				value={current}
				onblur={(event) => applyHex(event.currentTarget)}
				onkeydown={onhexkeydown}
				{@attach restore}
			/>
		</div>
		<input type="hidden" {name} {form} value={current} {disabled} />
	</div>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.color-picker) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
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
		display: grid;
		gap: var(--ui-space-3);

		&:where(.disabled) {
			opacity: var(--ui-opacity-disabled);
		}
	}

	/*
		The area, hue track and swatch show colors as content, as an image does, so forced colors mode
		keeps them. Their thumbs, inside, draw their own light and dark rings to show on any color.
	*/
	:where(.area, .hue-track, .swatch) {
		forced-color-adjust: none;
	}

	/* Saturation rises toward the inline end, and brightness toward the top. */
	:where(.area) {
		position: relative;
		block-size: var(--color-picker-area-block-size, 10rem);
		border-radius: var(--ui-radius-md);
		background-image:
			linear-gradient(to top, oklch(0% 0 none), transparent),
			linear-gradient(90deg, oklch(100% 0 none), transparent);
		touch-action: none;
		cursor: crosshair;

		&:where(:dir(rtl)) {
			background-image:
				linear-gradient(to top, oklch(0% 0 none), transparent),
				linear-gradient(270deg, oklch(100% 0 none), transparent);
		}
	}

	:where(.hue) {
		/* Room for half the thumb past each end of the track, so a press there still lands. */
		padding-inline: calc(var(--ui-space-4) / 2);
		touch-action: none;
		cursor: pointer;
	}

	/* Every hue once round, from 0 degrees at the inline start to 360 at the end. */
	:where(.hue-track) {
		position: relative;
		block-size: var(--ui-space-3);
		border-radius: var(--ui-radius-sm);
		background-image: linear-gradient(
			in hsl longer hue 90deg,
			oklch(62.8% 0.2577 29.23),
			oklch(62.8% 0.2577 29.23)
		);

		&:where(:dir(rtl)) {
			background-image: linear-gradient(
				in hsl longer hue 270deg,
				oklch(62.8% 0.2577 29.23),
				oklch(62.8% 0.2577 29.23)
			);
		}
	}

	:where(.thumb) {
		position: absolute;
		box-sizing: border-box;
		inline-size: var(--ui-space-4);
		block-size: var(--ui-space-4);
		margin-inline-start: calc(var(--ui-space-4) / -2);
		border: calc(var(--ui-border-width) * 2) solid oklch(100% 0 none);
		border-radius: 50%;
		box-shadow:
			0 0 0 var(--ui-border-width) oklch(0% 0 none / 0.6),
			inset 0 0 0 var(--ui-border-width) oklch(0% 0 none / 0.6);
		cursor: inherit;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}
	}

	/* Negative margins centre each thumb on its position, without a sideways translate. */
	:where(.area .thumb) {
		margin-block-end: calc(var(--ui-space-4) / -2);
	}

	:where(.hue-track .thumb) {
		inset-block: 0;
		margin-block: auto;
	}

	:where(.field) {
		display: grid;
		grid-template-columns: auto auto 1fr;
		align-items: center;
		gap: var(--ui-space-2);
	}

	:where(.swatch) {
		inline-size: var(--ui-space-8);
		block-size: var(--ui-space-8);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-sm);
	}

	:where(label) {
		color: var(--ui-color-fg-muted);
	}

	:where(input:not([type='hidden'])) {
		box-sizing: border-box;
		inline-size: 100%;
		min-inline-size: 0;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		font: inherit;
		font-variant-numeric: tabular-nums;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where(:disabled) {
			cursor: not-allowed;
		}

		&:where([aria-invalid='true']) {
			border-color: var(--ui-color-danger);
		}
	}

	:where(.disabled) :where(.area, .hue) {
		cursor: not-allowed;
	}
</style>
