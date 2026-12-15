import { describe, expect, it } from 'vitest';
import { asciiDigit, asciiDigits, isDigit } from '#lib/locale-digits/ascii-digits.js';

describe('asciiDigit', () => {
	it.each([
		['ASCII', '0123456789'],
		['Arabic-Indic', '٠١٢٣٤٥٦٧٨٩'],
		['Extended Arabic-Indic', '۰۱۲۳۴۵۶۷۸۹'],
		['Devanagari', '०१२३४५६७८९'],
		['fullwidth', '０１２３４５６７８９'],
		['mathematical bold', '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗'],
		['mathematical monospace', '𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿']
	])('rewrites %s digits as ASCII, with no locale', (_, digits) => {
		expect([...digits].map(asciiDigit).join('')).toBe('0123456789');
	});
});

describe('isDigit', () => {
	it.each(['7', '٧', '७', '７', '𝟕'])('takes %s, a digit in its script', (char) => {
		expect(isDigit(char)).toBe(true);
	});

	it.each(['a', '-', ' ', 'Ⅶ', '½', '²'])('refuses %s, which is no decimal digit', (char) => {
		expect(isDigit(char)).toBe(false);
	});
});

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
