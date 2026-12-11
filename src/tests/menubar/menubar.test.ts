import { describe, expect, it } from 'vitest';
import { menubarIndex, onMenubar } from '#lib/menubar/menubar.js';

describe('onMenubar', () => {
	it('tells a menubar item’s key from a menu item’s', () => {
		expect(onMenubar('3')).toBe(true);
		expect(onMenubar('3-0')).toBe(false);
	});
});

describe('menubarIndex', () => {
	it('gives the index of the menubar item a key is, or sits under', () => {
		expect(menubarIndex('4')).toBe(4);
		expect(menubarIndex('12-0-3')).toBe(12);
	});
});
