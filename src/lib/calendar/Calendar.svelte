<!--
	A month of dates to select one from, following the WAI-ARIA grid pattern
	(https://www.w3.org/WAI/ARIA/apg/patterns/grid/) as the date picker dialog example applies it:
	https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/

	The grid is one tab stop, with a roving tabindex: the arrow keys move focus between dates, and
	into the next or previous month past either end. The month's name is a polite live region, so a
	month changed from the buttons is announced. Each date is named in full, such as "Sunday, March
	1, 2026", so it makes sense without its column header.

	ARIA allows neither aria-invalid nor aria-required on a grid, so its dates, which take focus,
	carry both instead. Only the selected date is marked aria-selected, as in the APG example, so
	screen readers don't announce every other date as not selected. Inside a component that asks it
	to show a range, such as DateRangePicker, every date in the range is selected instead, and the
	range's ends are described by the text it gives them, which tells them from the dates between.
-->
<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import '../forms/hidden-constraint.css';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { takeInvalid } from '../forms/hidden-constraint.js';
	import {
		addMonthsToMonth,
		calendarFormat,
		clampDate,
		dateForKey,
		inRange,
		isBetweenEnds,
		isSelected,
		monthInRange,
		rangeEndsAt,
		monthOf,
		monthWeeks,
		parseDate,
		tabStopDate,
		today as localToday,
		type CalendarProps
	} from './calendar.js';
	import { shownRange } from './range-context.js';

	let {
		label,
		previousMonthLabel,
		nextMonthLabel,
		previousYearLabel,
		nextYearLabel,
		value = $bindable(),
		month = $bindable(),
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
		'aria-labelledby': consumerLabelledby,
		'aria-describedby': consumerDescribedBy,
		onkeydown: consumerOnkeydown,
		onfocusin: consumerOnfocusin,
		...rest
	}: CalendarProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const monthId = `${id}-month`;
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	// The month must be known on the first render; only without `month` or `value` does it come
	// from the clock, which the props documentation warns about.
	if (!parseDate(untrack(() => month))) {
		month = monthOf(parseDate(untrack(() => value)) ? untrack(() => value)! : localToday());
	}
	const initialMonth = untrack(() => month)!;

	let shownMonth = $derived(parseDate(month) ? month! : monthOf(localToday()));
	let gridId = $derived(idProp ?? `${id}-grid`);
	/** The browser's message for a failed `required`, set when a submit or check finds it. */
	let constraintMessage: string | undefined = $state();
	let shownError = $derived(error || constraintMessage);
	let labelledBy = $derived(joinIds(labelId, monthId, consumerLabelledby));
	let describedBy = $derived(
		fieldDescribedBy(id, { description, error: shownError }, consumerDescribedBy)
	);

	let format = $derived(calendarFormat(locale));
	let weekdays = $derived(format.weekdays(firstDayOfWeek));
	let weeks = $derived(monthWeeks(shownMonth, firstDayOfWeek));
	let previousMonth = $derived(addMonthsToMonth(shownMonth, -1));
	let nextMonth = $derived(addMonthsToMonth(shownMonth, 1));
	let previousYear = $derived(addMonthsToMonth(shownMonth, -12));
	let nextYear = $derived(addMonthsToMonth(shownMonth, 12));

	/** Today's date, read once mounted, so the server's clock never decides what's marked. */
	let today: string | undefined = $state();
	onMount(() => {
		today = localToday();
	});

	const rangeShown = shownRange();
	let shown = $derived(rangeShown?.());
	let range = $derived(shown?.range);
	const rangeEndIds = { start: `${id}-range-start`, end: `${id}-range-end` };
	const rangeEndsDescribedBy = (date: string) =>
		joinIds(
			...rangeEndsAt(date, range).map(
				(end) => (end === 'start' ? shown?.startLabel : shown?.endLabel) && rangeEndIds[end]
			)
		);

	/** The date focus was last on, which keeps the tab stop while its month is shown. */
	let focusedDate: string | undefined = $state();
	let tabStop = $derived(
		tabStopDate(shownMonth, {
			focused: focusedDate,
			value: range?.start ?? value,
			today,
			min,
			max
		})
	);

	let validity: HTMLInputElement | undefined = $state();

	function commit(next: string | undefined) {
		if (next) constraintMessage = undefined;
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function select(date: string) {
		if (disabled || !inRange(date, min, max)) return;
		commit(date);
	}

	const cellFor = (date: string | undefined) =>
		date ? ref?.querySelector<HTMLElement>(`[data-date="${date}"]`) : undefined;

	async function focusDate(date: string) {
		focusedDate = date;
		month = monthOf(date);
		await tick();
		cellFor(date)?.focus();
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLTableElement>) {
		const from = (event.target as HTMLElement).dataset.date;
		if (disabled || !from) return;
		// Modified keys belong to the browser and assistive technology.
		if (event.altKey || event.ctrlKey || event.metaKey) return;

		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			select(from);
			return;
		}

		const to = dateForKey(from, event, firstDayOfWeek, getComputedStyle(ref!).direction);
		if (to === undefined) return;
		event.preventDefault();
		void focusDate(clampDate(to, min, max));
	}

	function onfocusin(event: FocusEvent) {
		const date = (event.target as HTMLElement).dataset.date;
		if (date) focusedDate = date;
	}

	/**
	 * Shows `next` from a month or year button, moving focus on to the grid if the button can't go further,
	 * which disables it and would drop focus to the page.
	 */
	async function showMonth(next: string, event: MouseEvent & { currentTarget: HTMLButtonElement }) {
		const button = event.currentTarget;
		month = next;
		await tick();
		if (button.disabled) cellFor(tabStop)?.focus();
	}

	// The browser's own message would point at an input no one sees, so the calendar shows the
	// message itself.
	function oninvalid(event: Event & { currentTarget: HTMLInputElement }) {
		constraintMessage = takeInvalid(event, () => cellFor(tabStop)?.focus());
	}

	// The grid isn't a form control, so this input, which submits nothing, follows the form for it.
	const restore = restoreOnReset<HTMLInputElement>(() => {
		constraintMessage = undefined;
		focusedDate = undefined;
		month = initialMonth;
		commit(initialValue);
		// The form reset this input to its default, which needn't match the value.
		if (validity) validity.value = value ?? '';
	});
</script>

<div class={['calendar', className]} {style}>
	<div id={labelId} class="label">{label}</div>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control">
		<div class="header">
			{#if previousYearLabel}
				<button
					type="button"
					class="nav"
					aria-label={previousYearLabel}
					disabled={disabled || !monthInRange(previousYear, min, max)}
					onclick={(event) => showMonth(previousYear, event)}
				>
					<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true">
						<path d="M8 3.5 3.5 8 8 12.5M12.5 3.5 8 8l4.5 4.5" />
					</svg>
				</button>
			{/if}
			<button
				type="button"
				class="nav"
				aria-label={previousMonthLabel}
				disabled={disabled || !monthInRange(previousMonth, min, max)}
				onclick={(event) => showMonth(previousMonth, event)}
			>
				<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5 5.5 8l4.5 4.5" />
				</svg>
			</button>
			<div id={monthId} class="month" aria-live="polite">{format.month(shownMonth)}</div>
			<button
				type="button"
				class="nav"
				aria-label={nextMonthLabel}
				disabled={disabled || !monthInRange(nextMonth, min, max)}
				onclick={(event) => showMonth(nextMonth, event)}
			>
				<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true">
					<path d="M6 3.5 10.5 8 6 12.5" />
				</svg>
			</button>
			{#if nextYearLabel}
				<button
					type="button"
					class="nav"
					aria-label={nextYearLabel}
					disabled={disabled || !monthInRange(nextYear, min, max)}
					onclick={(event) => showMonth(nextYear, event)}
				>
					<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true">
						<path d="M3.5 3.5 8 8l-4.5 4.5M8 3.5l4.5 4.5L8 12.5" />
					</svg>
				</button>
			{/if}
		</div>

		<table
			{...rest}
			bind:this={ref}
			id={gridId}
			role="grid"
			aria-labelledby={labelledBy}
			aria-describedby={describedBy}
			aria-disabled={disabled ? 'true' : undefined}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
			onfocusin={composed(consumerOnfocusin, onfocusin)}
		>
			<thead>
				<tr>
					{#each weekdays as weekday (weekday.long)}
						<th scope="col" abbr={weekday.long}>{weekday.short}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each weeks as week (week.find(Boolean))}
					<tr>
						{#each week as date, column (date ?? `empty-${column}`)}
							{#if date}
								{@const enabled = inRange(date, min, max)}
								<td
									role="gridcell"
									tabindex={disabled ? undefined : date === tabStop ? 0 : -1}
									aria-label={format.date(date)}
									class={{ between: isBetweenEnds(date, range) }}
									aria-selected={isSelected(date, value, range) ? 'true' : undefined}
									aria-describedby={rangeEndsDescribedBy(date)}
									aria-disabled={enabled ? undefined : 'true'}
									aria-current={date === today ? 'date' : undefined}
									aria-invalid={shownError ? 'true' : undefined}
									aria-required={required ? 'true' : undefined}
									data-date={date}
									onclick={() => select(date)}
								>
									{format.day(date)}
								</td>
							{:else}
								<td role="gridcell"></td>
							{/if}
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>

		{#if shown?.startLabel}
			<span id={rangeEndIds.start} hidden>{shown.startLabel}</span>
		{/if}
		{#if shown?.endLabel}
			<span id={rangeEndIds.end} hidden>{shown.endLabel}</span>
		{/if}

		<input type="hidden" {name} {form} value={value ?? ''} {disabled} />
		<input type="hidden" {form} disabled {@attach restore} />
		{#if required}
			<!--
				A grid can't be required, so this input carries the constraint: the form won't submit
				while no date is selected. Focus a script gives it, such as to the form's first invalid
				field, goes on to the grid's tab stop.
			-->
			<input
				bind:this={validity}
				data-ui-hidden-constraint
				tabindex="-1"
				aria-hidden="true"
				autocomplete="off"
				required
				{form}
				{disabled}
				value={value ?? ''}
				onfocus={() => cellFor(tabStop)?.focus()}
				{oninvalid}
			/>
		{/if}
	</div>

	{#if shownError}
		<p id={errorId} class="error">{shownError}</p>
	{/if}
</div>

<style>
	:where(.calendar) {
		display: inline-grid;
		gap: var(--ui-space-1);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		position: relative;
		display: grid;
		gap: var(--ui-space-2);
		padding: var(--ui-space-2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);

		&:where(:has(td[aria-invalid='true'])) {
			border-color: var(--ui-color-danger);
		}

		&:where(:has(> table[aria-disabled='true'])) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where(.header) {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
	}

	:where(.month) {
		flex: 1;
		font-weight: var(--ui-font-weight-heading);
		text-align: center;
	}

	:where(.nav) {
		display: grid;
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
	}

	:where(.arrow) {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	:where(.arrow:dir(rtl)) {
		scale: -1 1;
	}

	:where(table) {
		border-collapse: separate;
		border-spacing: var(--ui-space-1);
		margin: calc(-1 * var(--ui-space-1));
	}

	:where(th) {
		padding: 0;
		color: var(--ui-color-fg-muted);
		font-weight: inherit;
		text-align: center;
	}

	:where(td) {
		min-inline-size: calc(var(--ui-space-8) + var(--ui-space-1));
		block-size: calc(var(--ui-space-8) + var(--ui-space-1));
		padding: 0;
		border: var(--ui-border-width) solid transparent;
		border-radius: var(--ui-radius-sm);
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	:where(td[data-date]) {
		cursor: pointer;

		&:where(:hover) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: 0;
		}

		&:where([aria-current='date']) {
			border-color: var(--ui-color-border);
			font-weight: var(--ui-font-weight-heading);
		}

		&:where([aria-selected='true']) {
			background: var(--ui-color-accent);
			color: var(--ui-color-bg);

			@media (forced-colors: active) {
				background: SelectedItem;
				color: SelectedItemText;
			}
		}

		/* The dates inside a range are lighter than its ends, so the ends stand out. In forced colors, only outlined. */
		&:where(.between) {
			background: color-mix(in oklch, var(--ui-color-accent) 20%, var(--ui-color-bg));
			color: var(--ui-color-fg);

			@media (forced-colors: active) {
				border-color: SelectedItem;
				background: Canvas;
				color: CanvasText;
			}
		}

		&:where([aria-disabled='true']:not([aria-selected='true'])) {
			background: transparent;
		}

		&:where([aria-disabled='true']) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
			text-decoration: line-through;
		}
	}

	:where(table[aria-disabled='true'] td) {
		cursor: inherit;
	}

	:where(table[aria-disabled='true'] td[data-date]:hover:not([aria-selected='true'])) {
		background: transparent;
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
