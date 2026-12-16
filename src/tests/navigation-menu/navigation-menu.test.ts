import { describe, expect, it } from 'vitest';
import { isSection, movedIndex, navigationMove } from '#lib/navigation-menu/navigation-menu.js';

describe('navigationMove', () => {
	it.each([
		['ArrowDown', 'next'],
		['ArrowRight', 'next'],
		['ArrowUp', 'previous'],
		['ArrowLeft', 'previous'],
		['Home', 'first'],
		['End', 'last']
	])('moves %s to the %s item in left-to-right text', (key, move) => {
		expect(navigationMove(key, 'ltr')).toBe(move);
	});

	it.each([
		['ArrowDown', 'next'],
		['ArrowLeft', 'next'],
		['ArrowUp', 'previous'],
		['ArrowRight', 'previous'],
		['Home', 'first'],
		['End', 'last']
	])('moves %s to the %s item in right-to-left text', (key, move) => {
		expect(navigationMove(key, 'rtl')).toBe(move);
	});

	it.each(['Enter', ' ', 'Tab', 'PageDown', 'a'])('makes no move for %j', (key) => {
		expect(navigationMove(key, 'ltr')).toBeUndefined();
	});
});

describe('movedIndex', () => {
	it('steps to the next and previous item', () => {
		expect(movedIndex(4, 1, 'next')).toBe(2);
		expect(movedIndex(4, 2, 'previous')).toBe(1);
	});

	it('stops at either end rather than wrapping', () => {
		expect(movedIndex(4, 3, 'next')).toBe(3);
		expect(movedIndex(4, 0, 'previous')).toBe(0);
	});

	it('goes to the first and last item', () => {
		expect(movedIndex(4, 2, 'first')).toBe(0);
		expect(movedIndex(4, 1, 'last')).toBe(3);
	});
});

describe('isSection', () => {
	it('tells a section, which holds links, from a link', () => {
		expect(isSection({ label: 'About', links: [] })).toBe(true);
		expect(isSection({ label: 'Home', href: '/' })).toBe(false);
	});
});
