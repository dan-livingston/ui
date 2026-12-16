import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { addDays } from '#lib/calendar/calendar.js';
import { setClock } from './clock.js';

const english = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });

/** The calendar cell of the `YYYY-MM-DD` date, found by its full English name. */
export const date = (iso: string) =>
	page.getByRole('gridcell', { name: dateNames(iso)[0], exact: true });

/** Sets the clock to noon local time on the `YYYY-MM-DD` date until the current test finishes. */
export function today(iso: string): void {
	setClock(new Date(`${iso}T12:00`));
}

/** The full English names of the `YYYY-MM-DD` dates, as their calendar cells are named. */
export const dateNames = (...isos: string[]) =>
	isos.map((iso) => english.format(new Date(`${iso}T00:00Z`)));

/** The accessible names of the dates the calendar marks selected, in order. */
export const selectedDates = () =>
	page
		.getByRole('gridcell', { selected: true })
		.all()
		.map((cell) => cell.element().getAttribute('aria-label'));

/**
 * The accessible names of the dates the calendar draws as a range, in order: those selected, and
 * those of a preview it draws without selecting them, which no role query can see.
 */
export const drawnDates = () =>
	dateCells()
		.filter((cell) => cell.ariaSelected === 'true' || cell.matches('.between, .end'))
		.map((cell) => cell.getAttribute('aria-label'));

/** The calendar's cells that hold a date, without the blank ones either side of the month. */
export const dateCells = () =>
	page
		.getByRole('gridcell')
		.elements()
		.filter((cell) => cell.ariaLabel);

/** The calendar's cells in the tab order, of which there should be one. */
export const tabStopCells = () =>
	page
		.getByRole('gridcell')
		.elements()
		.filter((cell) => cell.tabIndex === 0);

/** Whether every date is marked invalid, or none is, failing if they differ. */
export function datesInvalid(): boolean {
	const marks = dateCells().map((cell) => cell.getAttribute('aria-invalid'));
	expect(new Set(marks).size).toBe(1);
	return marks[0] === 'true';
}

/** The full English names of the dates from `start` to `end`, both `YYYY-MM-DD` and included. */
export function namesFrom(start: string, end: string): string[] {
	const isos: string[] = [];
	for (let day = start; day <= end; day = addDays(day, 1)) isos.push(day);
	return dateNames(...isos);
}
