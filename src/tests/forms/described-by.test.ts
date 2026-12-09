import { describe, expect, it } from 'vitest';
import { describedBy } from '#lib/forms/described-by.js';

describe('describedBy', () => {
	it('joins the IDs given, in order, skipping absent ones', () => {
		expect(describedBy('a', undefined, false, null, '', 'b')).toBe('a b');
	});

	it('is undefined without any ID', () => {
		expect(describedBy(undefined, false)).toBeUndefined();
		expect(describedBy()).toBeUndefined();
	});
});
