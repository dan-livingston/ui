import { describe, expect, it } from 'vitest';
import { labelContains } from '#lib/combobox/combobox.js';
import { labelledItem as option } from '../fixtures/labelled-item.js';

describe('labelContains', () => {
	it('matches case-insensitively anywhere in the label', () => {
		expect(labelContains(option('Blueberry'), 'BERRY')).toBe(true);
		expect(labelContains(option('Blueberry'), 'apple')).toBe(false);
	});

	it('ignores surrounding whitespace in the query', () => {
		expect(labelContains(option('Apple'), '  app ')).toBe(true);
	});

	it('matches everything for an empty query', () => {
		expect(labelContains(option('Apple'), '')).toBe(true);
	});
});
