<!--
	A text input for a date, with a button that opens a calendar in a modal dialog, following the
	WAI-ARIA date picker dialog example:
	https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/

	The dialog opens with focus on the selected date, or else today, and selecting a date, by click,
	Enter or Space, closes it, returning focus to the button. Escape, a click outside and the close
	button close it without a change. The input takes dates typed in the locale's numeric form; text
	that names no date it allows reverts when the input loses focus.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import Calendar from '../calendar/Calendar.svelte';
	import Button from '../button/Button.svelte';
	import { calendarFormat, openingDate } from '../calendar/calendar.js';
	import { setCalendarContext } from '../calendar/calendar-context.js';
	import { CalendarDialog } from '../date-field/calendar-dialog.svelte.js';
	import { DateEntry } from '../date-field/date-entry.svelte.js';
	import { dateText, parseFullDate } from '../date-field/date-text.js';
	import { composed } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { createPopup } from '../popup/create-popup.js';
	import type { DatePickerProps } from './date-picker.js';

	let {
		label,
		buttonLabel,
		changeButtonLabel,
		previousMonthLabel,
		nextMonthLabel,
		previousYearLabel,
		nextYearLabel,
		closeLabel,
		value = $bindable(),
		min,
		max,
		locale = 'en-US',
		firstDayOfWeek = 0,
		name,
		form,
		required = false,
		description,
		error,
		disabled = false,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		oninput: consumerOninput,
		onblur: consumerOnblur,
		onkeydown: consumerOnkeydown,
		...rest
	}: DatePickerProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const popup = createPopup(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));
	let dates = $derived(dateText(locale));
	let shownDate = $derived(parseFullDate(value) ? value : undefined);
	let triggerLabel = $derived(
		shownDate && changeButtonLabel
			? changeButtonLabel(calendarFormat(locale).date(shownDate))
			: buttonLabel
	);

	function commit(next: string | undefined) {
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	const entry = new DateEntry({
		get value() {
			return value;
		},
		get dates() {
			return dates;
		},
		get min() {
			return min;
		},
		get max() {
			return max;
		},
		commit
	});

	const dialog = new CalendarDialog();
	// Choosing the selected date again closes the dialog too, though nothing changes. The calendar
	// hands over the date in place of reporting a change, so its own form-reset handler, which
	// restores the value from when the dialog opened, never reaches the picker's value.
	setCalendarContext(() => ({ choose: commit, afterChoose: dialog.close }));

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		entry.showValue();
		input.value = entry.text;
	});
</script>

<div class={['date-picker', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control" {...popup.anchor}>
		<input
			{...rest}
			bind:this={ref}
			id={inputId}
			type="text"
			autocomplete="off"
			aria-describedby={describedBy}
			aria-invalid={error ? 'true' : undefined}
			{form}
			{required}
			{disabled}
			value={entry.text}
			oninput={composed(consumerOninput, entry.oninput)}
			onblur={composed(consumerOnblur, entry.apply)}
			onkeydown={composed(consumerOnkeydown, entry.onkeydown)}
			{@attach restore}
		/>
		<button
			type="button"
			class="trigger"
			aria-label={triggerLabel}
			aria-haspopup="dialog"
			{disabled}
			onclick={(event) => dialog.show(event, openingDate(shownDate, min, max))}
		>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				<rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
				<path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
			</svg>
		</button>
		<input type="hidden" {name} {form} value={value ?? ''} {disabled} />

		<dialog
			class="dialog"
			aria-modal="true"
			aria-label={label}
			{...popup.placement()}
			{@attach dialog.modal.attach}
			onclose={dialog.modal.onclose}
			onkeydown={dialog.modal.onkeydown}
			onpointerdown={dialog.backdrop.onpointerdown}
			onclick={dialog.backdrop.onclick}
		>
			{#if dialog.open}
				<div class="panel">
					<Calendar
						bind:ref={dialog.grid}
						{label}
						{previousMonthLabel}
						{nextMonthLabel}
						{previousYearLabel}
						{nextYearLabel}
						{value}
						month={dialog.month}
						{min}
						{max}
						{locale}
						{firstDayOfWeek}
					/>
					{#if closeLabel}
						<div class="actions">
							<Button onclick={dialog.close}>{closeLabel}</Button>
						</div>
					{/if}
				</div>
			{/if}
		</dialog>
	</div>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.date-picker) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		position: relative;
	}

	:where(input) {
		box-sizing: border-box;
		inline-size: 100%;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3) var(--ui-space-8);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		font: inherit;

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
		}
	}

	:where(.trigger) {
		position: absolute;
		inset-block: 0;
		inset-inline-end: var(--ui-space-1);
		display: grid;
		block-size: fit-content;
		margin-block: auto;
		padding: var(--ui-space-1);
		border: none;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: inherit;
		cursor: pointer;

		&:where(:hover:not(:disabled)) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: 0;
		}

		&:where(:disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}

		& :where(svg) {
			inline-size: var(--ui-icon-size);
			block-size: var(--ui-icon-size);
			fill: none;
			stroke: currentColor;
			stroke-width: 1.5;
			stroke-linecap: round;
		}
	}

	:where(.dialog) {
		box-sizing: border-box;
		/* The browser caps a modal dialog at its containing block, here the area beside the field, which would shrink it rather than flip it to the other side. */
		max-inline-size: none;
		max-block-size: none;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		font: inherit;

		/* Nested, so Svelte scopes it inside :where(). The calendar is anchored, not centred over a dimmed page. */
		&::backdrop {
			background: transparent;
		}
	}

	:where(.panel) {
		display: grid;
		gap: var(--ui-space-2);
		padding: var(--ui-space-3);
	}

	:where(.actions) {
		display: flex;
		justify-content: end;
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
