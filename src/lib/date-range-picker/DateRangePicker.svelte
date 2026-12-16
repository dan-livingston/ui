<!--
	Two text inputs for the first and last dates of a range, with a button that opens a calendar in
	a modal dialog, following the WAI-ARIA date picker dialog example, which picks one date:
	https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/
	The two inputs form a group, as the WAI-ARIA group role describes for related fields:
	https://www.w3.org/TR/wai-aria-1.2/#group

	The dialog opens with focus on the range's first date, or else today. The first date chosen, by
	click, Enter or Space, starts the range and the second ends it, in either order, which closes
	the dialog and returns focus to the button. Every date in the range is marked selected. Escape,
	a click outside and the close button close it without a change. Each input takes a date typed in
	the locale's numeric form; text that names no date it allows, one past the other input's date
	included, reverts when the input loses focus.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import Button from '../button/Button.svelte';
	import Calendar from '../calendar/Calendar.svelte';
	import {
		calendarFormat,
		earlierDate,
		inRange,
		laterDate,
		openingDate
	} from '../calendar/calendar.js';
	import { showRangeInCalendars } from '../calendar/range-context.js';
	import { CalendarDialog } from '../date-field/calendar-dialog.svelte.js';
	import { DateEntry } from '../date-field/date-entry.svelte.js';
	import { dateText } from '../date-field/date-text.js';
	import type { ElementEvent } from '../events/composed.js';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { createPopup } from '../popup/create-popup.js';
	import {
		ordered,
		rangeToShow,
		sameRange,
		validDates,
		type DateRange,
		type DateRangePickerProps
	} from './date-range-picker.js';

	let {
		label,
		startLabel,
		endLabel,
		buttonLabel,
		changeButtonLabel,
		previousMonthLabel,
		nextMonthLabel,
		previousYearLabel,
		nextYearLabel,
		closeLabel,
		endPrompt,
		value = $bindable(),
		min,
		max,
		locale = 'en-US',
		firstDayOfWeek = 0,
		startName,
		endName,
		form,
		required = false,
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
	}: DateRangePickerProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const startId = `${id}-start`;
	const endId = `${id}-end`;
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const popup = createPopup(id);
	const initialValue = untrack(() => value);

	let labelledBy = $derived(joinIds(labelId, consumerLabelledby));
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));
	let dates = $derived(dateText(locale));
	let shown = $derived(validDates(value));
	let triggerLabel = $derived.by(() => {
		if (!shown.start || !shown.end || !changeButtonLabel) return buttonLabel;
		const format = calendarFormat(locale);
		return changeButtonLabel(format.date(shown.start), format.date(shown.end));
	});

	/** The first date chosen in the calendar, which starts the range until the second ends it. */
	let anchor: string | undefined = $state();
	let startInput: HTMLInputElement | undefined = $state();
	let endInput: HTMLInputElement | undefined = $state();

	// While only the first date is chosen, it is the start, whichever end it turns out to be.
	showRangeInCalendars(() => ({
		range: rangeToShow(value, { anchor }),
		startLabel,
		endLabel: anchor === undefined ? endLabel : undefined
	}));

	function commit(next: DateRange | undefined) {
		if (sameRange(next, value)) return;
		value = next;
		onchange?.({ ...next });
	}

	// Each field takes only a date that keeps the range in order, so typing never swaps the two.
	const startEntry = new DateEntry({
		get value() {
			return value?.start;
		},
		get dates() {
			return dates;
		},
		get min() {
			return min;
		},
		get max() {
			return earlierDate(max, shown.end);
		},
		commit: (start) => commit({ ...value, start })
	});

	const endEntry = new DateEntry({
		get value() {
			return value?.end;
		},
		get dates() {
			return dates;
		},
		get min() {
			return laterDate(min, shown.start);
		},
		get max() {
			return max;
		},
		commit: (end) => commit({ ...value, end })
	});

	const dialog = new CalendarDialog((date) => {
		if (!inRange(date, min, max)) return false;
		if (anchor === undefined) {
			anchor = date;
			return true;
		}
		commit(ordered(anchor, date));
		anchor = undefined;
		dialog.close();
		return true;
	});

	function show(event: ElementEvent<MouseEvent, HTMLButtonElement>) {
		anchor = undefined;
		void dialog.show(event, openingDate(shown.start ?? shown.end, min, max));
	}

	const restore = restoreOnReset<HTMLInputElement>(() => {
		commit(initialValue);
		// The form reset both fields to their defaults, which needn't match the value.
		startEntry.showValue();
		endEntry.showValue();
		if (startInput) startInput.value = startEntry.text;
		if (endInput) endInput.value = endEntry.text;
	});
</script>

<div class={['date-range-picker', className]} {style}>
	<div id={labelId} class="label">{label}</div>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div
		{...rest}
		bind:this={ref}
		class="control"
		role="group"
		aria-labelledby={labelledBy}
		{...popup.anchor}
	>
		<div class="field">
			<label for={startId}>{startLabel}</label>
			<input
				bind:this={startInput}
				id={startId}
				type="text"
				autocomplete="off"
				aria-describedby={describedBy}
				aria-invalid={error ? 'true' : undefined}
				{form}
				{required}
				{disabled}
				value={startEntry.text}
				oninput={startEntry.oninput}
				onblur={startEntry.apply}
				onkeydown={startEntry.onkeydown}
				{@attach restore}
			/>
		</div>
		<div class="field">
			<label for={endId}>{endLabel}</label>
			<input
				bind:this={endInput}
				id={endId}
				type="text"
				autocomplete="off"
				aria-describedby={describedBy}
				aria-invalid={error ? 'true' : undefined}
				{form}
				{required}
				{disabled}
				value={endEntry.text}
				oninput={endEntry.oninput}
				onblur={endEntry.apply}
				onkeydown={endEntry.onkeydown}
			/>
		</div>
		<button
			type="button"
			class="trigger"
			aria-label={triggerLabel}
			aria-haspopup="dialog"
			{disabled}
			onclick={show}
		>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				<rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
				<path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
			</svg>
		</button>
		<input type="hidden" name={startName} {form} value={value?.start ?? ''} {disabled} />
		<input type="hidden" name={endName} {form} value={value?.end ?? ''} {disabled} />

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
						month={dialog.month}
						{min}
						{max}
						{locale}
						{firstDayOfWeek}
						onclick={dialog.ongridclick}
						onkeydown={dialog.ongridkeydown}
					/>
					{#if endPrompt}
						<!-- Rendered empty until it's needed, so screen readers announce the text as it appears. -->
						<p class={['prompt', { idle: anchor === undefined }]} aria-live="polite">
							{anchor === undefined ? '' : endPrompt}
						</p>
					{/if}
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
	:where(.date-range-picker) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	/* Two rows, labels then fields, which each field's own grid shares, so the button lines up with the inputs. */
	:where(.control) {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
		grid-template-rows: auto auto;
		column-gap: var(--ui-space-2);
		row-gap: var(--ui-space-1);
	}

	:where(.field) {
		display: grid;
		grid-row: span 2;
		grid-template-rows: subgrid;
	}

	:where(label) {
		color: var(--ui-color-fg-muted);
	}

	:where(input) {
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
		grid-area: 2 / 3;
		display: grid;
		place-items: center;
		padding-inline: var(--ui-space-2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		cursor: pointer;

		&:where(:hover:not(:disabled)) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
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
		/* The browser caps a modal dialog at its containing block, here the area beside the fields, which would shrink it rather than flip it to the other side. */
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
		position: relative;
		display: grid;
		gap: var(--ui-space-2);
		padding: var(--ui-space-3);
	}

	:where(.prompt) {
		margin: 0;

		/* Out of the panel's grid while empty, so it adds no gap, yet still a live region. */
		&:where(.idle) {
			position: absolute;
		}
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
