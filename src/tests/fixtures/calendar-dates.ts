import { page } from 'vitest/browser';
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
