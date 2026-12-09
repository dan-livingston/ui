import { describe, expect, it } from 'vitest';
import { tabOrder, nextTabStop, type TabCandidate } from '#lib/modal/tab-order.js';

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

const named = (name: string, candidate: TabCandidate = { tabIndex: 0 }) => ({ name, ...candidate });
const namesOf = (stops: { name: string }[]) => stops.map(({ name }) => name);

describe('tabOrder', () => {
	it('keeps document order for elements in the normal tab order', () => {
		expect(namesOf(tabOrder([named('a'), named('b'), named('c')]))).toEqual(['a', 'b', 'c']);
	});

	it('puts positive tabindex first, ascending, keeping document order between equals', () => {
		const candidates = [
			named('a'),
			named('b', { tabIndex: 2 }),
			named('c', { tabIndex: 1 }),
			named('d', { tabIndex: 2 })
		];

		expect(namesOf(tabOrder(candidates))).toEqual(['c', 'b', 'd', 'a']);
	});

	it('keeps an element reporting tabindex -1 in the normal order, as an editable region does', () => {
		expect(namesOf(tabOrder([named('a'), named('editable', { tabIndex: -1 })]))).toEqual([
			'a',
			'editable'
		]);
	});

	it('makes a radio group one stop, at its checked radio', () => {
		const candidates = [
			named('small', { tabIndex: 0, radioGroup: 'size' }),
			named('large', { tabIndex: 0, radioGroup: 'size', checked: true }),
			named('after')
		];

		expect(namesOf(tabOrder(candidates))).toEqual(['large', 'after']);
	});

	it('stops at the first radio of a group with none checked, and keeps groups apart', () => {
		const candidates = [
			named('small', { tabIndex: 0, radioGroup: 'size' }),
			named('red', { tabIndex: 0, radioGroup: 'color' }),
			named('large', { tabIndex: 0, radioGroup: 'size' }),
			named('blue', { tabIndex: 0, radioGroup: 'color', checked: true })
		];

		expect(namesOf(tabOrder(candidates))).toEqual(['small', 'blue']);
	});
});
