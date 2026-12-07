import { describe, expect, it } from 'vitest';
import { anchorName, positionArea } from '#lib/popup/popup.js';

describe('positionArea', () => {
	it.each([
		['bottom', 'start', 'block-end span-inline-end'],
		['bottom', 'center', 'block-end center'],
		['bottom', 'end', 'block-end span-inline-start'],
		['top', 'start', 'block-start span-inline-end'],
		['top', 'center', 'block-start center'],
		['top', 'end', 'block-start span-inline-start'],
		['right', 'start', 'inline-end span-block-end'],
		['right', 'center', 'inline-end center'],
		['right', 'end', 'inline-end span-block-start'],
		['left', 'start', 'inline-start span-block-end'],
		['left', 'center', 'inline-start center'],
		['left', 'end', 'inline-start span-block-start']
	] as const)('puts a %s popup aligned to the %s at %s', (side, align, area) => {
		expect(positionArea(side, align)).toBe(area);
	});
});

describe('anchorName', () => {
	it.each(['s1', 'app:form.1 x'])('makes a dashed ident from %j', (id) => {
		expect(anchorName(id)).toMatch(/^--[\w-]+$/);
	});

	it('keeps different IDs apart', () => {
		expect(anchorName('s1')).not.toBe(anchorName('s2'));
	});
});
