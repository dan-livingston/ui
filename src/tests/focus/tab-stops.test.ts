import { describe, expect, it } from 'vitest';
import { tabOrder, type TabCandidate } from '#lib/focus/tab-stops.js';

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
