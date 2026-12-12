import { describe, expect, it, vi } from 'vitest';
import { DateEntry } from '#lib/date-field/date-entry.svelte.js';
import { dateText } from '#lib/date-field/date-text.js';

/** A DateEntry over a value held in state, as a component's prop would be, with its commits spied on. */
function entryFor(initial: string | undefined, bounds: { min?: string; max?: string } = {}) {
	let value = $state(initial);
	const commit = vi.fn((next: string | undefined) => {
		value = next;
	});
	const entry = new DateEntry({
		get value() {
			return value;
		},
		dates: dateText('en-US'),
		min: bounds.min,
		max: bounds.max,
		commit
	});
	return {
		entry,
		commit,
		setValue: (next: string | undefined) => {
			value = next;
		}
	};
}

const typed = (entry: DateEntry, text: string) => {
	entry.text = text;
};

describe('DateEntry', () => {
	it('shows the value written out, following it as it changes', () => {
		const { entry, setValue } = entryFor('2026-03-12');
		expect(entry.text).toBe('03/12/2026');

		setValue('2026-04-01');

		expect(entry.text).toBe('04/01/2026');
	});

	it('takes typed text naming a date in range, writing it out', () => {
		const { entry, commit } = entryFor('2026-03-12', { min: '2026-03-01', max: '2026-03-31' });
		typed(entry, '3/5/2026');
		expect(entry.unfinished).toBe(true);

		entry.apply();

		expect(commit).toHaveBeenCalledExactlyOnceWith('2026-03-05');
		expect(entry.text).toBe('03/05/2026');
		expect(entry.unfinished).toBe(false);
	});

	it.each([
		['text that names no date', 'soon'],
		['a date before min', '2/28/2026'],
		['a date after max', '4/1/2026']
	])('reverts %s', (_, text) => {
		const { entry, commit } = entryFor('2026-03-12', { min: '2026-03-01', max: '2026-03-31' });
		typed(entry, text);

		entry.apply();

		expect(commit).not.toHaveBeenCalled();
		expect(entry.text).toBe('03/12/2026');
	});

	it('clears the value for empty text', () => {
		const { entry, commit } = entryFor('2026-03-12');
		typed(entry, '  ');

		entry.apply();

		expect(commit).toHaveBeenCalledExactlyOnceWith(undefined);
		expect(entry.text).toBe('');
	});

	it('leaves a value that names no date alone while the text is untouched', () => {
		const { entry, commit } = entryFor('2026-02-30');

		entry.apply();

		expect(commit).not.toHaveBeenCalled();
		expect(entry.text).toBe('');
	});

	it('drops typed text on showValue', () => {
		const { entry, commit } = entryFor('2026-03-12');
		typed(entry, '4/1');

		entry.showValue();

		expect(entry.text).toBe('03/12/2026');
		expect(commit).not.toHaveBeenCalled();
	});
});
