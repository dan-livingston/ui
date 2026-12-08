import { describe, expect, it } from 'vitest';
import { labelContains, nextEnabledIndex, type ComboboxOption } from '#lib/combobox/combobox.js';

const option = (label: string, disabled = false): ComboboxOption => ({
	value: label.toLowerCase(),
	label,
	disabled
});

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

describe('nextEnabledIndex', () => {
	const options = [option('A'), option('B', true), option('C'), option('D')];

	it('starts from the first or last enabled option when nothing is active', () => {
		expect(nextEnabledIndex(options, -1, 1)).toBe(0);
		expect(nextEnabledIndex(options, -1, -1)).toBe(3);
	});

	it('skips disabled options', () => {
		expect(nextEnabledIndex(options, 0, 1)).toBe(2);
		expect(nextEnabledIndex(options, 2, -1)).toBe(0);
	});

	it('wraps around both ends', () => {
		expect(nextEnabledIndex(options, 3, 1)).toBe(0);
		expect(nextEnabledIndex(options, 0, -1)).toBe(3);
	});

	it('returns -1 when no option is enabled', () => {
		expect(nextEnabledIndex([option('A', true)], -1, 1)).toBe(-1);
		expect(nextEnabledIndex([], -1, 1)).toBe(-1);
	});
});
