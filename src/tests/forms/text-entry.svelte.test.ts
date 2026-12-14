import { describe, expect, it, vi } from 'vitest';
import { TextEntry } from '#lib/forms/text-entry.svelte.js';

/** A TextEntry over a number held in state, written in digits, with its commits spied on. */
function entryFor(initial: number | undefined, locked = false) {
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
		locked,
		commit
	});
	return { entry, commit };
}

const enter = () => new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });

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

	it('takes unfinished text on Enter instead of letting it submit, and lets finished text submit', () => {
		const { entry, commit } = entryFor(4);
		const finished = enter();
		entry.onkeydown(finished);
		expect(finished.defaultPrevented).toBe(false);

		entry.text = '7';
		const unfinished = enter();
		entry.onkeydown(unfinished);

		expect(unfinished.defaultPrevented).toBe(true);
		expect(commit).toHaveBeenCalledExactlyOnceWith(7);
	});

	it('keeps its value while locked, letting Enter submit', () => {
		const { entry, commit } = entryFor(4, true);
		entry.text = '7';

		entry.apply();
		const event = enter();
		entry.onkeydown(event);

		expect(commit).not.toHaveBeenCalled();
		expect(event.defaultPrevented).toBe(false);
	});
});
