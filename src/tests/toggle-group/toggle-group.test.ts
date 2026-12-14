import { describe, expect, it } from 'vitest';
import { tabStopIndex } from '#lib/toggle-group/toggle-group.js';
import { planets } from '../fixtures/planets.js';

describe('tabStopIndex', () => {
	it('is the first enabled item when none is pressed or focused', () => {
		expect(tabStopIndex(planets, [], undefined)).toBe(0);
	});

	it('is the first enabled pressed item', () => {
		expect(tabStopIndex(planets, ['earth', 'mars', 'venus'], undefined)).toBe(1);
	});

	it('passes over a pressed item that is disabled', () => {
		expect(tabStopIndex(planets, ['earth', 'mars'], undefined)).toBe(3);
	});

	it('is the item last focused, over a pressed one', () => {
		expect(tabStopIndex(planets, ['mercury'], 'mars')).toBe(3);
	});

	it('skips a last focused item that has since been disabled', () => {
		expect(tabStopIndex(planets, ['mars'], 'earth')).toBe(3);
	});

	it('is -1 when every item is disabled', () => {
		const disabled = planets.map((item) => ({ ...item, disabled: true }));
		expect(tabStopIndex(disabled, ['mercury'], 'mercury')).toBe(-1);
	});
});
