import { describe, expect, it } from 'vitest';
import {
	cornerOf,
	opensFromKeyboard,
	pointIn,
	pointInsets
} from '#lib/context-menu/context-menu.js';
import { press } from '../fixtures/key-press.js';

describe('pointInsets', () => {
	it('measures a point from the left edge in left-to-right text', () => {
		expect(pointInsets({ x: 30, y: 40 }, 'ltr', 500)).toEqual({ block: 40, inline: 30 });
	});

	it('measures a point from the right edge in right-to-left text', () => {
		expect(pointInsets({ x: 30, y: 40 }, 'rtl', 500)).toEqual({ block: 40, inline: 470 });
	});
});

describe('cornerOf', () => {
	const viewport = { width: 500, height: 400 };

	it('gives the bottom-left corner in left-to-right text', () => {
		expect(cornerOf({ left: 10, right: 90, bottom: 60 }, 'ltr', viewport)).toEqual({
			x: 10,
			y: 60
		});
	});

	it('gives the bottom-right corner in right-to-left text', () => {
		expect(cornerOf({ left: 10, right: 90, bottom: 60 }, 'rtl', viewport)).toEqual({
			x: 90,
			y: 60
		});
	});

	it('keeps the corner of an element reaching past the viewport inside it', () => {
		expect(cornerOf({ left: -20, right: 900, bottom: 1000 }, 'ltr', viewport)).toEqual({
			x: 0,
			y: 400
		});
		expect(cornerOf({ left: -20, right: 900, bottom: -5 }, 'rtl', viewport)).toEqual({
			x: 500,
			y: 0
		});
	});
});

describe('pointIn', () => {
	const rect = { left: 10, right: 90, top: 20, bottom: 60 };

	it('finds a point on the rect, edges included', () => {
		expect(pointIn({ x: 50, y: 40 }, rect)).toBe(true);
		expect(pointIn({ x: 10, y: 20 }, rect)).toBe(true);
		expect(pointIn({ x: 90, y: 60 }, rect)).toBe(true);
	});

	it('finds no point beside the rect on any side', () => {
		expect(pointIn({ x: 9, y: 40 }, rect)).toBe(false);
		expect(pointIn({ x: 91, y: 40 }, rect)).toBe(false);
		expect(pointIn({ x: 50, y: 19 }, rect)).toBe(false);
		expect(pointIn({ x: 50, y: 61 }, rect)).toBe(false);
	});
});

describe('opensFromKeyboard', () => {
	it('leaves F10 alone without Shift', () => {
		expect(opensFromKeyboard(press('F10'))).toBe(false);
	});

	it('leaves keys held with Alt, Control or Meta to the browser', () => {
		expect(opensFromKeyboard(press('F10', { shiftKey: true, ctrlKey: true }))).toBe(false);
		expect(opensFromKeyboard(press('ContextMenu', { altKey: true }))).toBe(false);
		expect(opensFromKeyboard(press('ContextMenu', { metaKey: true }))).toBe(false);
	});
});
