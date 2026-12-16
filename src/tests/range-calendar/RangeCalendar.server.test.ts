import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import RangeCalendarFixture from '../fixtures/RangeCalendarFixture.svelte';
import {
	ariaLabels,
	byId,
	elementIds,
	has,
	hasAttribute,
	hasClass,
	isSubmittedInput,
	isTag,
	one as oneOf,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

const march = { start: '2026-03-12', end: '2026-03-15' };

function renderOnServer(props: Partial<ComponentProps<typeof RangeCalendarFixture>> = {}) {
	const { body } = render(RangeCalendarFixture, {
		props: {
			label: 'Stay',
			startLabel: 'Check-in',
			endLabel: 'Check-out',
			month: '2026-03',
			startName: 'from',
			endName: 'to',
			...props
		}
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);

	return {
		elements,
		one,
		label: () => one(hasClass('label')),
		month: () => one(hasClass('month')),
		grid: () => one(has('role', 'grid')),
		dates: () => elements.filter(hasAttribute('data-date')),
		date: (date: string) => one(has('data-date', date)),
		submitted: () => elements.filter(isSubmittedInput),
		required: () => elements.filter(hasAttribute('required')),
		buttons: () => elements.filter(isTag('button'))
	};
}

const isoDates = (dates: ServerElement[]) => dates.map((date) => date.attributes['data-date']);

describe('RangeCalendar on the server', () => {
	it('renders the month in a grid named by its label and month', () => {
		const { grid, label, month, dates } = renderOnServer();

		expect(label().text).toBe('Stay');
		expect(month().text).toBe('March 2026');
		expect(grid().name).toBe('table');
		expect(grid().attributes['aria-labelledby']).toBe(
			`${String(label().attributes.id)} ${String(month().attributes.id)}`
		);
		expect(dates()).toHaveLength(31);
	});

	it('marks every date in the range selected, the dates between lighter, and submits each end', () => {
		const { dates, submitted } = renderOnServer({ value: march });

		expect(isoDates(dates().filter(has('aria-selected', 'true')))).toEqual([
			'2026-03-12',
			'2026-03-13',
			'2026-03-14',
			'2026-03-15'
		]);
		expect(isoDates(dates().filter(hasClass('between')))).toEqual(['2026-03-13', '2026-03-14']);
		expect(submitted().map((input) => input.attributes)).toEqual([
			expect.objectContaining({ name: 'from', value: '2026-03-12' }),
			expect.objectContaining({ name: 'to', value: '2026-03-15' })
		]);
	});

	it('describes the range’s ends by their labels', () => {
		const { elements, date } = renderOnServer({ value: march });

		const described = (iso: string) => byId(elements, date(iso).attributes['aria-describedby']);
		expect(described('2026-03-12').text).toBe('Check-in');
		expect(described('2026-03-15').text).toBe('Check-out');
		expect(date('2026-03-13').attributes).not.toHaveProperty('aria-describedby');
	});

	it('puts its tab stop on the range’s first date', () => {
		const { dates } = renderOnServer({ value: march });

		expect(isoDates(dates().filter(has('tabindex', '0')))).toEqual(['2026-03-12']);
	});

	it('shows the month of the range’s first date without a month', () => {
		const { month } = renderOnServer({ month: undefined, value: { start: '2025-07-04' } });

		expect(month().text).toBe('July 2025');
	});

	it('names months and days in its locale, from the week start given', () => {
		const { month, elements } = renderOnServer({ locale: 'fr', firstDayOfWeek: 1 });

		expect(month().text).toBe('mars 2026');
		expect(elements.filter(isTag('th'))[0].attributes.abbr).toBe('lundi');
	});

	it('disables dates outside min and max, and the buttons for months beyond them', () => {
		const { dates, buttons } = renderOnServer({ min: '2026-03-10', max: '2026-03-20' });

		expect(dates().filter(has('aria-disabled', 'true'))).toHaveLength(20);
		for (const button of buttons()) expect(button.attributes).toHaveProperty('disabled');
	});

	it('renders year buttons, named, only given their labels', () => {
		expect(ariaLabels(renderOnServer().buttons())).toEqual(['Previous month', 'Next month']);
		const { buttons } = renderOnServer({
			previousYearLabel: 'Previous year',
			nextYearLabel: 'Next year'
		});

		expect(ariaLabels(buttons())).toEqual([
			'Previous year',
			'Previous month',
			'Next month',
			'Next year'
		]);
	});

	it('marks the end alone, in its month, when the range has only an end', () => {
		const { month, dates } = renderOnServer({ month: undefined, value: { end: '2025-07-04' } });

		expect(month().text).toBe('July 2025');
		expect(isoDates(dates().filter(has('aria-selected', 'true')))).toEqual(['2025-07-04']);
	});

	it('submits empty strings, with nothing selected, without a value', () => {
		const { dates, submitted } = renderOnServer();

		expect(dates().filter(hasAttribute('aria-selected'))).toEqual([]);
		expect(submitted().map((input) => input.attributes.value ?? '')).toEqual(['', '']);
	});

	it('meets required only with both dates', () => {
		const half = renderOnServer({ required: true, value: { start: '2026-03-12' } }).required();
		const whole = renderOnServer({ required: true, value: march }).required();

		expect(half).toHaveLength(1);
		expect(half[0].attributes.value ?? '').toBe('');
		expect(whole[0].attributes.value).toBe('2026-03-12');
		expect(renderOnServer({ value: march }).required()).toEqual([]);
	});

	it('renders the end prompt empty, as a polite live region', () => {
		const { one } = renderOnServer({ endPrompt: 'Now choose the check-out date' });

		const prompt = one(hasClass('prompt'));
		expect(prompt.attributes['aria-live']).toBe('polite');
		expect(prompt.text.trim()).toBe('');
	});

	it('ties its fields to the named form', () => {
		const { elements } = renderOnServer({ form: 'booking', required: true });

		const inputs = elements.filter((element) => element.name === 'input');
		expect(inputs.length).toBeGreaterThan(0);
		for (const input of inputs) expect(input.attributes.form).toBe('booking');
	});

	it('disables its grid and fields when disabled', () => {
		const { grid, submitted, dates } = renderOnServer({ disabled: true, value: march });

		expect(grid().attributes['aria-disabled']).toBe('true');
		expect(dates().filter(hasAttribute('tabindex'))).toEqual([]);
		for (const input of submitted()) expect(input.attributes).toHaveProperty('disabled');
	});

	it('renders the description and error, linked to the grid', () => {
		const { grid, dates, one } = renderOnServer({ description: 'Pick two', error: 'Required' });

		const description = one((element) => element.text === 'Pick two');
		const error = one((element) => element.text === 'Required');
		expect(grid().attributes['aria-describedby']).toBe(
			`${String(description.attributes.id)} ${String(error.attributes.id)}`
		);
		expect(dates().every(has('aria-invalid', 'true'))).toBe(true);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, value: march, description: 'Pick two' });

		expect(elements.filter(has('role', 'grid'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts class and style on the root, and other attributes on the grid only', () => {
		const { elements, grid } = renderOnServer({
			class: 'wide',
			style: 'width: 30rem',
			title: 'Pick',
			'data-test': 'stay'
		});

		const root = oneOf(elements, hasClass('range-calendar'));
		expect(root.attributes).toMatchObject({ class: expect.stringContaining('wide') as string });
		expect(root.attributes.style).toBe('width: 30rem');
		expect(grid().attributes).toMatchObject({ title: 'Pick', 'data-test': 'stay' });
		expect(elements.filter(has('data-test', 'stay'))).toHaveLength(1);
	});
});
