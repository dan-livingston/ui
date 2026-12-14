import { describe, expect, it } from 'vitest';
import { asciiDigits } from '#lib/locale-digits/ascii-digits.js';

describe('asciiDigits', () => {
	it.each([
		['ar-EG', '٠١٢٣٤٥٦٧٨٩'],
		['fa', '۰۱۲۳۴۵۶۷۸۹'],
		['hi-IN-u-nu-deva', '०१२३४५६७८९'],
		['en-US', '0123456789']
	])('rewrites the digits of %s as ASCII', (locale, digits) => {
		expect(asciiDigits(locale)(digits)).toBe('0123456789');
	});

	it('leaves ASCII digits and every other character as they are', () => {
		expect(asciiDigits('ar-EG')('12:٣٠ م')).toBe('12:30 م');
	});
});
