import { describe, expect, it } from 'vitest';
import { formatNumber, inputModeFor, parseNumber } from '#lib/number-field/number-field.js';
import { numberRange } from '#lib/range/number-range.js';

describe('parseNumber', () => {
	it.each<[string, number]>([
		['42', 42],
		['-3', -3],
		['+3', 3],
		['1.5', 1.5],
		['.5', 0.5],
		['1.', 1],
		[' 7 ', 7],
		['1e3', 1000],
		['2.5E-2', 0.025]
	])('reads %j as %d', (text, number) => {
		expect(parseNumber(text)).toBe(number);
	});

	it.each(['', ' ', '-', '+', '.', 'abc', '1a', '0x10', '1,5', '1e', 'Infinity', '1e999', '--1'])(
		'reads %j as no number',
		(text) => {
			expect(parseNumber(text)).toBeUndefined();
		}
	);
});

describe('formatNumber', () => {
	it('writes a number as JavaScript does', () => {
		expect(formatNumber(1.5)).toBe('1.5');
		expect(formatNumber(-0.25)).toBe('-0.25');
	});

	it('writes no value as an empty string', () => {
		expect(formatNumber(undefined)).toBe('');
	});

	it('writes numbers that parse back to themselves', () => {
		for (const number of [1e21, 1e-7, 0.1 + 0.2]) {
			expect(parseNumber(formatNumber(number))).toBe(number);
		}
	});
});

describe('inputModeFor', () => {
	it('asks for digits alone for whole steps from a whole, non-negative min', () => {
		expect(inputModeFor(numberRange(0, 10, 1))).toBe('numeric');
	});

	it('asks for a decimal point for decimal steps, or none given', () => {
		expect(inputModeFor(numberRange(0, 10, 0.5))).toBe('decimal');
		expect(inputModeFor(numberRange(0, 10))).toBe('decimal');
		expect(inputModeFor(numberRange(0.5, 10, 1))).toBe('decimal');
	});

	it('asks for the full keyboard when a value may be negative', () => {
		expect(inputModeFor(numberRange())).toBe('text');
		expect(inputModeFor(numberRange(-5, 5, 1))).toBe('text');
	});
});
