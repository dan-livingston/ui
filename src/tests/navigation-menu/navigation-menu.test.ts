import { describe, expect, it } from 'vitest';
import {
	isSection,
	navigationIndex,
	navigationSteps
} from '#lib/navigation-menu/navigation-menu.js';

describe('navigationSteps', () => {
	it.each([
		['ArrowDown', 1],
		['ArrowRight', 1],
		['ArrowUp', -1],
		['ArrowLeft', -1]
	])('steps %s by %i in left-to-right text', (key, step) => {
		expect(navigationSteps('ltr').get(key)).toBe(step);
	});

	it.each([
		['ArrowDown', 1],
		['ArrowLeft', 1],
		['ArrowUp', -1],
		['ArrowRight', -1]
	])('steps %s by %i in right-to-left text', (key, step) => {
		expect(navigationSteps('rtl').get(key)).toBe(step);
	});
});

describe('navigationIndex', () => {
	it('steps to the next and previous item with the arrows of either axis', () => {
		expect(navigationIndex(4, 1, 'ArrowDown', 'ltr')).toBe(2);
		expect(navigationIndex(4, 1, 'ArrowRight', 'ltr')).toBe(2);
		expect(navigationIndex(4, 2, 'ArrowUp', 'ltr')).toBe(1);
		expect(navigationIndex(4, 2, 'ArrowLeft', 'ltr')).toBe(1);
	});

	it('swaps Left and Right in right-to-left text', () => {
		expect(navigationIndex(4, 1, 'ArrowLeft', 'rtl')).toBe(2);
		expect(navigationIndex(4, 2, 'ArrowRight', 'rtl')).toBe(1);
	});

	it('stops at either end rather than wrapping', () => {
		expect(navigationIndex(4, 3, 'ArrowDown', 'ltr')).toBe(3);
		expect(navigationIndex(4, 0, 'ArrowUp', 'ltr')).toBe(0);
	});

	it('goes to the first and last item with Home and End', () => {
		expect(navigationIndex(4, 2, 'Home', 'ltr')).toBe(0);
		expect(navigationIndex(4, 1, 'End', 'ltr')).toBe(3);
	});

	it.each(['Enter', ' ', 'Tab', 'PageDown', 'a'])('makes no move for %j', (key) => {
		expect(navigationIndex(4, 1, key, 'ltr')).toBeUndefined();
	});
});

describe('isSection', () => {
	it('tells a section, which holds links, from a link', () => {
		expect(isSection({ label: 'About', links: [] })).toBe(true);
		expect(isSection({ label: 'Home', href: '/' })).toBe(false);
	});
});
