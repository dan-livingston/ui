<!--
	A field the user types a number into, or steps with the arrow keys and optional buttons, following
	the WAI-ARIA spinbutton pattern: https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/

	The input is a text input with the spinbutton role rather than a native number input, whose arrow
	keys, wheel and spinner differ between browsers and can't be labelled. The text the user types
	sets the value as they type, empty while it isn't a number; leaving the field, or pressing Enter,
	moves the value into range and onto a step and rewrites the text to match. A hidden input submits
	the value.

	The buttons are left out of the tab order, as in the APG's examples: the arrow keys do what they
	do from the input. Pressing one keeps focus where it was.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { validStep } from '../range/range.js';
	import { numberRange, outOfRange, settle, stepBy, valueForKey } from '../range/number-range.js';
	import {
		formatNumber,
		inputModeFor,
		parseNumber,
		type NumberFieldProps
	} from './number-field.js';

	let {
		label,
		value = $bindable(),
		min,
		max,
		step,
		pageStep,
		incrementLabel,
		decrementLabel,
		name,
		form,
		required = false,
		description,
		error,
		disabled = false,
		readonly = false,
		inputmode,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		oninput: consumerOninput,
		onkeydown: consumerOnkeydown,
		onblur: consumerOnblur,
		...rest
	}: NumberFieldProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	let range = $derived(numberRange(min, max, step));
	let current = $derived(Number.isFinite(value) ? value : undefined);
	let settled = $derived(current === undefined ? undefined : settle(current, range));
	let locked = $derived(disabled || Boolean(readonly));
	let atMax = $derived(current !== undefined && range.max !== undefined && current >= range.max);
	let atMin = $derived(current !== undefined && range.min !== undefined && current <= range.min);

	// What the user typed, kept while it still spells the value, so that text on its way to a number,
	// such as "1." or "-", isn't rewritten under the caret.
	let draft: string | undefined = $state();
	let text = $derived(
		draft !== undefined && parseNumber(draft) === current ? draft : formatNumber(current)
	);

	function commit(next: number | undefined) {
		if (next === current) return;
		value = next;
		onchange?.(next);
	}

	function settleText() {
		// A read-only field, like a native one, keeps the value it was given.
		if (locked) return;
		commit(settled);
		draft = undefined;
	}

	function moveBy(distance: number) {
		if (locked) return;
		commit(stepBy(current, distance, range));
		draft = undefined;
	}

	function oninput(event: Event & { currentTarget: HTMLInputElement }) {
		draft = event.currentTarget.value;
		commit(parseNumber(draft));
	}

	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (event.key === 'Enter') {
			if (locked) return;
			// Enter submits only once the text shows the settled value, so leaving the field wouldn't change it.
			if (formatNumber(settled) === event.currentTarget.value) return;
			event.preventDefault();
			settleText();
			return;
		}
		if (locked || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const next = valueForKey(event.key, current, {
			range,
			pageStep: validStep(pageStep ?? NaN, range.step * 10)
		});
		if (next === undefined) return;
		event.preventDefault();
		commit(next);
		draft = undefined;
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		draft = undefined;
		input.value = text;
	});

	// Keeps focus where it was, on the input or elsewhere, as pressing a native spinner does.
	const keepFocus = (event: MouseEvent) => event.preventDefault();
</script>

<div class={['number-field', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control">
		<input
			{...rest}
			bind:this={ref}
			id={inputId}
			type="text"
			role="spinbutton"
			inputmode={inputmode ?? inputModeFor(range)}
			value={text}
			{form}
			{required}
			{disabled}
			{readonly}
			aria-valuenow={current}
			aria-valuemin={range.min}
			aria-valuemax={range.max}
			aria-describedby={describedBy}
			aria-invalid={error || outOfRange(current, range) ? 'true' : undefined}
			oninput={composed(consumerOninput, oninput)}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
			onblur={composed(consumerOnblur, settleText)}
			{@attach restore}
		/>
		{#if decrementLabel}
			<button
				type="button"
				tabindex="-1"
				aria-label={decrementLabel}
				aria-controls={inputId}
				disabled={locked || atMin}
				onmousedown={keepFocus}
				onclick={() => moveBy(-range.step)}
			>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" /></svg>
			</button>
		{/if}
		{#if incrementLabel}
			<button
				type="button"
				tabindex="-1"
				aria-label={incrementLabel}
				aria-controls={inputId}
				disabled={locked || atMax}
				onmousedown={keepFocus}
				onclick={() => moveBy(range.step)}
			>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg>
			</button>
		{/if}
	</div>
	<input type="hidden" {name} {form} value={current ?? ''} {disabled} />

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.number-field) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		display: flex;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);

		&:where(:has(input:focus-visible)) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where(:has(input:disabled)) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}

		&:where(:has(input[aria-invalid='true'])) {
			border-color: var(--ui-color-danger);

			/* Forced colors drop the danger color, and an out-of-range value has no message beside it. */
			@media (forced-colors: active) {
				border-style: dashed;
			}
		}
	}

	:where(input) {
		flex: 1;
		box-sizing: border-box;
		min-inline-size: 0;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: none;
		border-radius: var(--ui-radius-md);
		background: transparent;
		color: inherit;
		font: inherit;
		font-variant-numeric: tabular-nums;
		outline: none;

		&:where(:disabled) {
			cursor: inherit;
		}
	}

	/* Segments of the control's frame, not freestanding icon buttons: icon-button.css would be mostly overridden. */
	:where(button) {
		display: grid;
		place-items: center;
		padding-inline: var(--ui-space-3);
		border: none;
		border-inline-start: var(--ui-border-width) solid var(--ui-color-border);
		background: transparent;
		color: inherit;
		cursor: pointer;

		&:where(:last-child) {
			border-start-end-radius: var(--ui-radius-md);
			border-end-end-radius: var(--ui-radius-md);
		}

		&:where(:hover:enabled) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:disabled) {
			cursor: not-allowed;

			& :where(svg) {
				opacity: var(--ui-opacity-disabled);
			}
		}
	}

	:where(svg) {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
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
</style>
