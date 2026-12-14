<!--
	A field the user types a time into, or steps with the arrow keys, following the WAI-ARIA
	spinbutton pattern: https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/

	The input is a text input with the spinbutton role rather than a native time input, whose
	segments, pickers and keys differ between browsers and can't be labelled. Its value is the
	minutes after midnight, announced as the time the locale writes. Without bounds, stepping wraps
	around midnight, as in a native time input. The text the user types takes effect when they leave
	the field or press Enter: a time moves into range and onto a step, and text that names none
	reverts. A hidden input submits the time as `HH:MM`.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { TextEntry } from '../forms/text-entry.svelte.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { settle } from '../range/number-range.js';
	import {
		minutesForKey,
		minutesOf,
		outOfBounds,
		timeOf,
		timeRange,
		timeText,
		type TimeFieldProps
	} from './time-field.js';

	let {
		label,
		value = $bindable(),
		min,
		max,
		step,
		locale = 'en-US',
		name,
		form,
		required = false,
		description,
		error,
		disabled = false,
		readonly = false,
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
	}: TimeFieldProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	let times = $derived(timeText(locale));
	let range = $derived(timeRange(min, max, step));
	let current = $derived(minutesOf(value));
	let locked = $derived(disabled || Boolean(readonly));

	function commit(next: number | undefined) {
		if (next === current) return;
		const time = next === undefined ? undefined : timeOf(next);
		value = time;
		onchange?.(time);
	}

	const entry = new TextEntry<number>({
		get value() {
			return current;
		},
		format: (minutes) => times.format(minutes),
		parse: (text) => {
			const typed = times.parse(text);
			return typed === undefined ? undefined : settle(typed, range);
		},
		get locked() {
			return locked;
		},
		commit
	});

	function onkeydown(event: KeyboardEvent) {
		entry.onkeydown(event);
		if (locked || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (minutesForKey(event.key, current, range) === undefined) return;
		event.preventDefault();
		// Steps from the time being typed, if the text names one.
		entry.apply();
		commit(minutesForKey(event.key, current, range));
		entry.showValue();
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(minutesOf(initialValue));
		entry.showValue();
		input.value = entry.text;
	});
</script>

<div class={['time-field', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<input
		{...rest}
		bind:this={ref}
		id={inputId}
		type="text"
		role="spinbutton"
		value={entry.text}
		{form}
		{required}
		{disabled}
		{readonly}
		aria-valuenow={current}
		aria-valuetext={current === undefined ? undefined : times.format(current)}
		aria-valuemin={range.start}
		aria-valuemax={range.end}
		aria-describedby={describedBy}
		aria-invalid={error || outOfBounds(current, range) ? 'true' : undefined}
		oninput={composed(consumerOninput, entry.oninput)}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
		onblur={composed(consumerOnblur, entry.apply)}
		{@attach restore}
	/>
	<input
		type="hidden"
		{name}
		{form}
		value={current === undefined ? '' : timeOf(current)}
		{disabled}
	/>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.time-field) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(input) {
		box-sizing: border-box;
		inline-size: 100%;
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
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}

		&:where([aria-invalid='true']) {
			border-color: var(--ui-color-danger);

			/* Forced colors drop the danger color, and a time outside the range has no message beside it. */
			@media (forced-colors: active) {
				border-style: dashed;
			}
		}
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
