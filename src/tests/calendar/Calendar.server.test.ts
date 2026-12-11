import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CalendarFixture from '../fixtures/CalendarFixture.svelte';
import {
	elementIds,
	has,
	hasAttribute,
	hasClass,
	isTag,
	one as oneOf,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof CalendarFixture>> = {}) {
	const { body } = render(CalendarFixture, {
		props: { label: 'Due date', month: '2026-03', name: 'due', ...props }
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
		buttons: () => elements.filter(isTag('button')),
		/** The hidden input that submits under the calendar's name. */
		submitted: () =>
			one((element) => has('type', 'hidden')(element) && 'name' in element.attributes),
		/** The hidden input that follows the form for resets, which submits nothing. */
		resetAnchor: () =>
			one((element) => has('type', 'hidden')(element) && !('name' in element.attributes)),
		required: () => elements.filter(hasAttribute('required'))
	};
}

const tabStops = (dates: ServerElement[]) =>
	dates.filter(has('tabindex', '0')).map((date) => date.attributes['data-date']);

describe('Calendar on the server', () => {
	it('renders the month in a grid named by its label and month, each date named in full', () => {
		const { label, month, grid, dates, date } = renderOnServer();

		expect(month().text).toBe('March 2026');
		expect(grid().name).toBe('table');
		expect(grid().attributes['aria-labelledby']).toBe(
			`${String(label().attributes.id)} ${String(month().attributes.id)}`
		);
		expect(dates()).toHaveLength(31);
		expect(date('2026-03-01').attributes['aria-label']).toBe('Sunday, March 1, 2026');
		expect(date('2026-03-01').text.trim()).toBe('1');
	});

	it('marks the selected date, puts its tab stop there, and submits it', () => {
		const { dates, date, submitted } = renderOnServer({ value: '2026-03-12' });

		expect(dates().filter(has('aria-selected', 'true'))).toEqual([date('2026-03-12')]);
		expect(tabStops(dates())).toEqual(['2026-03-12']);
		expect(submitted().attributes).toMatchObject({ name: 'due', value: '2026-03-12' });
	});

	it('shows the month of its value without a month', () => {
		const { month } = renderOnServer({ month: undefined, value: '2025-07-04' });

		expect(month().text).toBe('July 2025');
	});

	it('submits an empty string, with its tab stop on the first day, without a value', () => {
		const { dates, submitted } = renderOnServer();

		expect(tabStops(dates())).toEqual(['2026-03-01']);
		expect(submitted().attributes.value ?? '').toBe('');
	});

	it('marks no date as today, which only the browser knows', () => {
		const { dates } = renderOnServer({ month: undefined });

		expect(dates().filter(hasAttribute('aria-current'))).toEqual([]);
	});

	it('names months and days in its locale, from the week start given', () => {
		const { month, elements, date } = renderOnServer({ locale: 'fr', firstDayOfWeek: 1 });

		expect(month().text).toBe('mars 2026');
		const headers = elements.filter(isTag('th'));
		expect(headers.map((header) => header.attributes.abbr)).toEqual([
			'lundi',
			'mardi',
			'mercredi',
			'jeudi',
			'vendredi',
			'samedi',
			'dimanche'
		]);
		expect(date('2026-03-01').attributes['aria-label']).toBe('dimanche 1 mars 2026');
	});

	it('disables dates outside min and max, the buttons for months beyond them, and starts within them', () => {
		const { dates, buttons } = renderOnServer({ min: '2026-03-10', max: '2026-03-20' });

		expect(dates().filter(has('aria-disabled', 'true'))).toHaveLength(20);
		expect(tabStops(dates())).toEqual(['2026-03-10']);
		for (const button of buttons()) expect(button.attributes).toHaveProperty('disabled');
	});

	it('names its buttons and keeps them from submitting', () => {
		const { buttons } = renderOnServer();

		expect(buttons().map((button) => button.attributes)).toEqual([
			expect.objectContaining({ type: 'button', 'aria-label': 'Previous month' }),
			expect.objectContaining({ type: 'button', 'aria-label': 'Next month' })
		]);
		for (const button of buttons()) expect(button.attributes).not.toHaveProperty('disabled');
	});

	it('renders year buttons, named, only given their labels', () => {
		const { buttons } = renderOnServer({
			previousYearLabel: 'Previous year',
			nextYearLabel: 'Next year'
		});

		expect(buttons().map((button) => button.attributes['aria-label'])).toEqual([
			'Previous year',
			'Previous month',
			'Next month',
			'Next year'
		]);
	});

	it('marks only the selected date selected, and every date required when required', () => {
		const { dates } = renderOnServer({ value: '2026-03-12', required: true });

		expect(dates().filter(hasAttribute('aria-selected'))).toHaveLength(1);
		expect(dates().every(has('aria-required', 'true'))).toBe(true);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, description: 'Pick one', error: 'Required' });

		expect(elements.filter(has('role', 'grid'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids.length).toBeGreaterThan(0);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('renders the description and error, linked to the grid, and marks the dates invalid', () => {
		const { grid, dates, one } = renderOnServer({
			description: 'Pick one',
			error: 'Required',
			'aria-describedby': 'hint'
		});

		const description = one((element) => element.text === 'Pick one');
		const error = one((element) => element.text === 'Required');
		expect(grid().attributes['aria-describedby']).toBe(
			`${String(description.attributes.id)} ${String(error.attributes.id)} hint`
		);
		expect(dates().every(has('aria-invalid', 'true'))).toBe(true);
	});

	it('carries required on a field of its own', () => {
		const { submitted, required } = renderOnServer({ required: true, value: '2026-03-12' });

		expect(submitted().attributes).not.toHaveProperty('required');
		expect(required()).toHaveLength(1);
		expect(required()[0].attributes).toMatchObject({
			tabindex: '-1',
			'aria-hidden': 'true',
			value: '2026-03-12'
		});
		expect(required()[0].attributes).not.toHaveProperty('name');
	});

	it('renders no required field without required', () => {
		expect(renderOnServer().required()).toEqual([]);
	});

	it('ties its fields to the named form', () => {
		const { submitted, required, resetAnchor } = renderOnServer({
			form: 'invoice',
			required: true
		});

		expect(submitted().attributes.form).toBe('invoice');
		expect(required()[0].attributes.form).toBe('invoice');
		expect(resetAnchor().attributes.form).toBe('invoice');
	});

	it('takes a disabled calendar out of the tab order and disables its fields and buttons', () => {
		const { grid, dates, buttons, submitted, required } = renderOnServer({
			disabled: true,
			required: true,
			value: '2026-03-12'
		});

		expect(grid().attributes['aria-disabled']).toBe('true');
		expect(dates().filter(hasAttribute('tabindex'))).toEqual([]);
		for (const button of buttons()) expect(button.attributes).toHaveProperty('disabled');
		expect(submitted().attributes).toHaveProperty('disabled');
		expect(required()[0].attributes).toHaveProperty('disabled');
	});

	it('uses a consumer id for the grid and adds a consumer aria-labelledby', () => {
		const { grid, label, month } = renderOnServer({ id: 'due-grid', 'aria-labelledby': 'when' });

		expect(grid().attributes.id).toBe('due-grid');
		expect(grid().attributes['aria-labelledby']).toBe(
			`${String(label().attributes.id)} ${String(month().attributes.id)} when`
		);
	});

	it('puts other attributes on the grid only', () => {
		const { grid, submitted } = renderOnServer({ title: 'Pick', 'data-test': 'due' });

		expect(grid().attributes).toMatchObject({ title: 'Pick', 'data-test': 'due' });
		expect(submitted().attributes).not.toHaveProperty('data-test');
	});
});
