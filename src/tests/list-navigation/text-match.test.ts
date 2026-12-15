import { describe, expect, it } from 'vitest';
import { textContains } from '#lib/list-navigation/text-match.js';

describe('textContains', () => {
	it('matches case-insensitively anywhere in the text', () => {
		expect(textContains('Blueberry', 'BERRY')).toBe(true);
		expect(textContains('Blueberry', 'apple')).toBe(false);
	});

	it('ignores surrounding whitespace in the query', () => {
		expect(textContains('Apple', '  app ')).toBe(true);
	});

	it('matches everything for an empty query', () => {
		expect(textContains('Apple', '')).toBe(true);
	});
});
