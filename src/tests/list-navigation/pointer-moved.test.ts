import { describe, expect, it } from 'vitest';
import { pointerMoved } from '#lib/list-navigation/pointer-moved.js';

describe('pointerMoved', () => {
	it.each([
		[3, 0],
		[0, -2],
		[1, 1]
	])('is true for a move of %i, %i', (movementX, movementY) => {
		expect(pointerMoved({ movementX, movementY })).toBe(true);
	});

	it('is false for a move that went nowhere, as WebKit fires when a list scrolls under the pointer', () => {
		expect(pointerMoved({ movementX: 0, movementY: 0 })).toBe(false);
	});
});
