import { describe, expect, it } from 'vitest';
import { describedBy, fieldDescribedBy, fieldIds } from '#lib/forms/described-by.js';

describe('describedBy', () => {
	it('joins the IDs given, in order, skipping absent ones', () => {
		expect(describedBy('a', undefined, false, null, '', 'b')).toBe('a b');
	});

	it('is undefined without any ID', () => {
		expect(describedBy(undefined, false)).toBeUndefined();
		expect(describedBy()).toBeUndefined();
	});
});

describe('fieldIds', () => {
	it('derives the description and error IDs from the field’s ID', () => {
		expect(fieldIds('f1')).toEqual({ description: 'f1-description', error: 'f1-error' });
	});
});

describe('fieldDescribedBy', () => {
	it('lists the description, the error, then the consumer’s IDs', () => {
		expect(fieldDescribedBy('f1', { description: 'Hint', error: 'Wrong' }, 'extra')).toBe(
			'f1-description f1-error extra'
		);
	});

	it('leaves out a message that isn’t shown', () => {
		expect(fieldDescribedBy('f1', { error: 'Wrong' })).toBe('f1-error');
		expect(fieldDescribedBy('f1', { description: 'Hint', error: '' })).toBe('f1-description');
	});

	it('is undefined with nothing to describe the field', () => {
		expect(fieldDescribedBy('f1', {})).toBeUndefined();
	});
});
