import { describe, expect, it } from 'vitest';
import { anchorName, positionArea } from '#lib/popup/popup.js';

describe('positionArea', () => {
	it.each([
		['bottom', 'start', 'self-block-end span-self-inline-end'],
		['bottom', 'center', 'self-block-end center'],
		['bottom', 'end', 'self-block-end span-self-inline-start'],
		['top', 'start', 'self-block-start span-self-inline-end'],
		['top', 'center', 'self-block-start center'],
		['top', 'end', 'self-block-start span-self-inline-start'],
		['end', 'start', 'self-inline-end span-self-block-end'],
		['end', 'center', 'self-inline-end center'],
		['end', 'end', 'self-inline-end span-self-block-start'],
		['start', 'start', 'self-inline-start span-self-block-end'],
		['start', 'center', 'self-inline-start center'],
		['start', 'end', 'self-inline-start span-self-block-start']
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
