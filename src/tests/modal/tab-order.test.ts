import { describe, expect, it } from 'vitest';
import { nextTabStop } from '#lib/modal/tab-order.js';

describe('nextTabStop', () => {
	it('moves Tab from the last tabbable element to the first', () => {
		expect(nextTabStop({ before: 2, after: 0 }, 3, false)).toBe(0);
	});

	it('moves Shift+Tab from the first tabbable element to the last', () => {
		expect(nextTabStop({ before: 0, after: 2 }, 3, true)).toBe(2);
	});

	it('moves Shift+Tab from the dialog itself, ahead of every tabbable element, to the last', () => {
		expect(nextTabStop({ before: 0, after: 3 }, 3, true)).toBe(2);
	});

	it.each([
		['Tab', { before: 0, after: 2 }, false, 1],
		['Tab', { before: 1, after: 1 }, false, 2],
		['Shift+Tab', { before: 2, after: 0 }, true, 1],
		['Shift+Tab', { before: 1, after: 1 }, true, 0]
	] as const)('moves %s on a tab stop to the next one that way', (_, at, back, next) => {
		expect(nextTabStop(at, 3, back)).toBe(next);
	});

	it.each([
		['Tab', false, 1],
		['Shift+Tab', true, 0]
	] as const)('moves %s from between tab stops to the nearest one that way', (_, back, next) => {
		expect(nextTabStop({ before: 1, after: 2 }, 3, back)).toBe(next);
	});

	it('moves Tab from the dialog itself, ahead of every tabbable element, to the first', () => {
		expect(nextTabStop({ before: 0, after: 3 }, 3, false)).toBe(0);
	});

	it.each([false, true])(
		'keeps focus where it is with no tabbable element (backward: %s)',
		(back) => {
			expect(nextTabStop({ before: 0, after: 0 }, 0, back)).toBeNull();
		}
	);

	it('wraps a single tabbable element onto itself', () => {
		expect(nextTabStop({ before: 0, after: 0 }, 1, false)).toBe(0);
		expect(nextTabStop({ before: 0, after: 0 }, 1, true)).toBe(0);
	});
});
