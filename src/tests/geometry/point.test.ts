import { describe, expect, it } from 'vitest';
import { pointIn } from '#lib/geometry/point.js';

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
