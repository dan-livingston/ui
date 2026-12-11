import { page } from 'vitest/browser';
import { setClock } from './clock.js';

const english = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });

/** The calendar cell of the `YYYY-MM-DD` date, found by its full English name. */
export const date = (iso: string) =>
	page.getByRole('gridcell', { name: english.format(new Date(`${iso}T00:00Z`)), exact: true });

/** Sets the clock to noon local time on the `YYYY-MM-DD` date until the current test finishes. */
export function today(iso: string): void {
	setClock(new Date(`${iso}T12:00`));
}
