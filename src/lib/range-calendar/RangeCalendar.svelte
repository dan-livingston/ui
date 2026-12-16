<!--
	A month of dates to select a range from, following the WAI-ARIA grid pattern
	(https://www.w3.org/WAI/ARIA/apg/patterns/grid/) as the date picker dialog example applies it:
	https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/

	It is a Calendar that shows a range: the first date chosen, by click, Enter or Space, starts the
	range and the second ends it, in either order. Until then, the dates from the first to the one
	hovered or focused show as the range the second would make, its ends described by `startLabel`
	and `endLabel`, with only the first marked selected; Escape drops it. Once both are chosen, every
	date in the range is marked selected.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import Calendar from '../calendar/Calendar.svelte';
	import { monthOf, parseDate } from '../calendar/calendar.js';
	import { getCalendarContext, setCalendarContext } from '../calendar/calendar-context.js';
	// The range helpers and the public DateRange type stay in DateRangePicker's module: exported
	// types show on their folder's docs page, so a folder with no page could hold none of them.
	import {
		ordered,
		rangeToShow,
		sameRange,
		validDates,
		type DateRange
	} from '../date-range-picker/date-range-picker.js';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import type { RangeCalendarProps } from './range-calendar.js';

	let {
		label,
		startLabel,
		endLabel,
		previousMonthLabel,
		nextMonthLabel,
		previousYearLabel,
		nextYearLabel,
		endPrompt,
		value = $bindable(),
		month = $bindable(),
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
		onkeydown: consumerOnkeydown,
		onfocusin: consumerOnfocusin,
		onpointerover: consumerOnpointerover,
		onpointerleave: consumerOnpointerleave,
		...rest
	}: RangeCalendarProps = $props();

	const initialValue = untrack(() => value);

	// Calendar opens on the month of its own value, which here stands only for a finished range.
	if (!parseDate(untrack(() => month))) {
		const first = rangeToShow(initialValue)?.start;
		if (first) month = monthOf(first);
	}

	/** The first date chosen, which starts the range until the second ends it. */
	let anchor: string | undefined = $state();
	/** The date focus is on in the grid. */
	let focused: string | undefined = $state();
	/** The date last hovered or focused, which the range would end at if chosen. */
	let pointed: string | undefined = $state();

	let complete = $derived.by(() => {
		const { start, end } = validDates(value);
		return start !== undefined && end !== undefined;
	});

	// Read before setting its own, which its Calendar sees in place of it.
	const outer = getCalendarContext();
	setCalendarContext(() => ({
		range: rangeToShow(value, { anchor }),
		// Drawn, not marked selected, so assistive technology hears only the dates actually chosen.
		preview: anchor === undefined ? undefined : rangeToShow(value, { anchor, pointed, min, max }),
		startLabel,
		endLabel,
		choose
	}));

	function commit(next: DateRange | undefined) {
		if (sameRange(next, value)) return;
		value = next;
		onchange?.({ ...next });
	}

	function choose(date: string) {
		if (anchor === undefined) {
			anchor = date;
			pointed = date;
			return;
		}
		commit(ordered(anchor, date));
		anchor = undefined;
		outer?.().afterChoose?.();
	}

	const dateOf = (target: EventTarget | null) =>
		(target as HTMLElement | null)?.closest<HTMLElement>('[data-date]')?.dataset.date;

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLTableElement>) {
		if (event.key !== 'Escape' || anchor === undefined) return;
		event.preventDefault();
		anchor = undefined;
	}

	function onfocusin(event: ElementEvent<FocusEvent, HTMLTableElement>) {
		focused = dateOf(event.target);
		pointed = focused;
	}

	function onpointerover(event: ElementEvent<PointerEvent, HTMLTableElement>) {
		const date = dateOf(event.target);
		if (date) pointed = date;
	}

	function onpointerleave() {
		pointed = focused;
	}

	const restore = restoreOnReset<HTMLInputElement>(() => {
		anchor = undefined;
		// Inside a picker, this value is the one from when its dialog opened, not the form's.
		if (outer?.().afterChoose) return;
		commit(initialValue);
	});
</script>

<div class={['range-calendar', className]} {style}>
	<!-- Calendar's own value stands for a finished range, so its `required` holds until both dates are chosen. -->
	<Calendar
		{...rest}
		bind:ref
		bind:month
		{label}
		{previousMonthLabel}
		{nextMonthLabel}
		{previousYearLabel}
		{nextYearLabel}
		value={complete ? validDates(value).start : undefined}
		{min}
		{max}
		{locale}
		{firstDayOfWeek}
		{form}
		{required}
		{description}
		{error}
		{disabled}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
		onfocusin={composed(consumerOnfocusin, onfocusin)}
		onpointerover={composed(consumerOnpointerover, onpointerover)}
		onpointerleave={composed(consumerOnpointerleave, onpointerleave)}
	/>
	{#if endPrompt}
		<!-- Rendered empty until it's needed, so screen readers announce the text as it appears. -->
		<p class={['prompt', { idle: anchor === undefined }]} aria-live="polite">
			{anchor === undefined ? '' : endPrompt}
		</p>
	{/if}
	<!-- Left out without names, as inside DateRangePicker, whose own fields submit the range. -->
	{#if startName}
		<input type="hidden" name={startName} {form} value={value?.start ?? ''} {disabled} />
	{/if}
	{#if endName}
		<input type="hidden" name={endName} {form} value={value?.end ?? ''} {disabled} />
	{/if}
	<input type="hidden" {form} disabled {@attach restore} />
</div>

<style>
	:where(.range-calendar) {
		position: relative;
		display: inline-grid;
		gap: var(--ui-space-2);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.prompt) {
		margin: 0;

		/* Out of the grid while empty, so it adds no gap, yet still a live region. */
		&:where(.idle) {
			position: absolute;
		}
	}
</style>
