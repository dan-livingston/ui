import { describe, expect, it } from 'vitest';
import { dateText, parseFullDate } from '#lib/date-picker/date-picker.js';

describe('parseFullDate', () => {
	it('reads a YYYY-MM-DD date', () => {
		expect(parseFullDate('2026-03-15')).toEqual({ year: 2026, month: 3, day: 15 });
	});

	it.each([undefined, '', '2026-03', '2026-02-30', '2026-03-15x'])(
		'reads no date from %j',
		(text) => {
			expect(parseFullDate(text)).toBeUndefined();
		}
	);
});

describe('dateText', () => {
	it.each([
		['en-US', '03/12/2026'],
		['en-GB', '12/03/2026'],
		['de', '12.03.2026'],
		['ja', '2026/03/12'],
		['ar-EG', '١٢‏/٠٣‏/٢٠٢٦']
	])('writes a date in the numeric form of %s', (locale, text) => {
		expect(dateText(locale).format('2026-03-12')).toBe(text);
	});

	it('pads years before 1000 to four digits', () => {
		expect(dateText('en-US').format('0099-01-02')).toBe('01/02/0099');
	});

	it.each([undefined, '', '2026-03', '2026-02-30', 'soon'])(
		'writes nothing for %j, which is no date',
		(date) => {
			expect(dateText('en-US').format(date)).toBe('');
		}
	);

	it.each([
		['en-US', '03/12/2026'],
		['en-GB', '12/03/2026'],
		['de', '12.03.2026'],
		['ja', '2026/03/12'],
		['ar-EG', '١٢‏/٠٣‏/٢٠٢٦']
	])('reads back what it writes in %s', (locale, text) => {
		expect(dateText(locale).parse(text)).toBe('2026-03-12');
	});

	it('reads fields in the locale’s order with any separators, and without leading zeros', () => {
		const { parse } = dateText('en-US');

		expect(parse('3/12/2026')).toBe('2026-03-12');
		expect(parse(' 3-12 2026 ')).toBe('2026-03-12');
		expect(dateText('de').parse('1.2.2026')).toBe('2026-02-01');
	});

	it('reads ASCII digits in a locale with digits of its own', () => {
		expect(dateText('ar-EG').parse('12/03/2026')).toBe('2026-03-12');
	});

	it('reads YYYY-MM-DD in any locale', () => {
		expect(dateText('en-US').parse('2026-03-12')).toBe('2026-03-12');
		expect(dateText('de').parse('2026-03-12')).toBe('2026-03-12');
	});

	it.each([
		['too few fields', '03/2026'],
		['too many fields', '03/12/2026/1'],
		['a two-digit year', '03/12/26'],
		['a month past 12', '13/12/2026'],
		['a day past the month’s end', '02/30/2026'],
		['a three-digit month', '003/12/2026'],
		['no digits', 'tomorrow']
	])('reads nothing from %s', (_, text) => {
		expect(dateText('en-US').parse(text)).toBeUndefined();
	});
});
