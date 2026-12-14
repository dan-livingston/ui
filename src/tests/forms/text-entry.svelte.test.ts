import { describe, expect, it, vi } from 'vitest';
import { TextEntry } from '#lib/forms/text-entry.svelte.js';

/** A TextEntry over a number held in state, written in digits, with its commits spied on. */
function entryFor(
	initial: number | undefined,
	options: { locked?: boolean; holdsValue?: boolean } = {}
) {
	let value = $state(initial);
	const commit = vi.fn((next: number | undefined) => {
		value = next;
	});
	const entry = new TextEntry<number>({
		get value() {
			return value;
		},
		format: (number) => (number === undefined ? '' : String(number)),
		parse: (text) => (/^\d+$/.test(text) ? Number(text) : undefined),
		...options,
		commit
	});
	return { entry, commit };
}

describe('TextEntry', () => {
	it('takes typed text naming a value, formatting it', () => {
		const { entry, commit } = entryFor(4);
		entry.text = '12';

		entry.apply();

		expect(commit).toHaveBeenCalledExactlyOnceWith(12);
		expect(entry.text).toBe('12');
	});

	it('reverts text naming no value, and clears the value for empty text', () => {
		const { entry, commit } = entryFor(4);
		entry.text = 'four';
		entry.apply();
		expect(entry.text).toBe('4');
		expect(commit).not.toHaveBeenCalled();

		entry.text = ' ';
		entry.apply();
		expect(commit).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it('keeps its value while locked', () => {
		const { entry, commit } = entryFor(4, { locked: true });
		entry.text = '7';

		entry.apply();

		expect(commit).not.toHaveBeenCalled();
	});

	it('reverts empty text when it always holds a value', () => {
		const { entry, commit } = entryFor(4, { holdsValue: true });
		entry.text = '';

		entry.apply();

		expect(commit).not.toHaveBeenCalled();
		expect(entry.text).toBe('4');
	});
});
