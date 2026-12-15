import { describe, expect, it } from 'vitest';
import { activeSlots, clickSelection, editCode, slotAt } from '#lib/otp-field/otp-field.js';

describe('editCode', () => {
	it('keeps a typed digit, moving the caret past it', () => {
		expect(editCode('12', '123', 3, 'numeric', 6)).toEqual({ value: '123', caret: 3 });
	});

	it('drops a character the field doesn’t take, leaving the caret where it was', () => {
		expect(editCode('12', '12a', 3, 'numeric', 6)).toEqual({ value: '12', caret: 2 });
		expect(editCode('1234', '12x34', 3, 'numeric', 6)).toEqual({ value: '1234', caret: 2 });
	});

	it('takes letters and digits when alphanumeric, keeping their case', () => {
		expect(editCode('', 'aB3', 3, 'alphanumeric', 6)).toEqual({ value: 'aB3', caret: 3 });
		expect(editCode('', 'A-é_1', 5, 'alphanumeric', 6)).toEqual({ value: 'A1', caret: 2 });
	});

	it('cleans up a pasted code, keeping only its characters', () => {
		expect(editCode('', '123-456', 7, 'numeric', 6)).toEqual({ value: '123456', caret: 6 });
		expect(editCode('', 'Your code is 482 913.', 21, 'numeric', 6)).toEqual({
			value: '482913',
			caret: 6
		});
	});

	it.each([
		['Arabic-Indic', '٤٨٢٩١٣'],
		['Extended Arabic-Indic', '۴۸۲۹۱۳'],
		['Devanagari', '४८२९१३'],
		['fullwidth', '４８２９１３'],
		['mathematical bold', '𝟒𝟖𝟐𝟗𝟏𝟑'],
		['mathematical monospace', '𝟺𝟾𝟸𝟿𝟷𝟹']
	])('turns %s digits into ASCII ones', (_, digits) => {
		expect(editCode('', digits, digits.length, 'numeric', 6)).toEqual({
			value: '482913',
			caret: 6
		});
	});

	it('cuts a longer paste into an empty field to the code’s length', () => {
		expect(editCode('', '12345678', 8, 'numeric', 6)).toEqual({ value: '123456', caret: 6 });
		expect(editCode('', '12345678', 3, 'numeric', 6)).toEqual({ value: '123456', caret: 3 });
	});

	it('cuts the tail of a paste that overflows a partly filled code', () => {
		expect(editCode('12345', '1278345', 4, 'numeric', 6)).toEqual({ value: '127834', caret: 4 });
		expect(editCode('4', '4482913', 7, 'numeric', 6)).toEqual({ value: '448291', caret: 6 });
	});

	it('refuses typing into a full code, as a native maxlength does, keeping the caret', () => {
		expect(editCode('123456', '1234567', 7, 'numeric', 6)).toEqual({
			value: '123456',
			caret: 6
		});
		expect(editCode('123456', '1293456', 3, 'numeric', 6)).toEqual({
			value: '123456',
			caret: 2
		});
		expect(editCode('123456', '12993456', 4, 'numeric', 6)).toEqual({
			value: '123456',
			caret: 2
		});
	});

	it('takes an edit that replaces part of a full code without overflowing it', () => {
		expect(editCode('123456', '129456', 3, 'numeric', 6)).toEqual({ value: '129456', caret: 3 });
	});

	it('takes a deletion', () => {
		expect(editCode('123', '13', 1, 'numeric', 6)).toEqual({ value: '13', caret: 1 });
		expect(editCode('123', '', 0, 'numeric', 6)).toEqual({ value: '', caret: 0 });
	});

	it('fits a code of any length', () => {
		expect(editCode('123', '1234', 4, 'numeric', 4)).toEqual({ value: '1234', caret: 4 });
		expect(editCode('1234', '12345', 5, 'numeric', 4)).toEqual({ value: '1234', caret: 4 });
	});
});

describe('activeSlots', () => {
	it('marks the box at the caret', () => {
		expect(activeSlots(0, 0, 6)).toEqual({ first: 0, last: 0 });
		expect(activeSlots(3, 3, 6)).toEqual({ first: 3, last: 3 });
	});

	it('marks the last box while the caret is past it, in a full code', () => {
		expect(activeSlots(6, 6, 6)).toEqual({ first: 5, last: 5 });
	});

	it('marks every box a selection covers', () => {
		expect(activeSlots(2, 3, 6)).toEqual({ first: 2, last: 2 });
		expect(activeSlots(0, 6, 6)).toEqual({ first: 0, last: 5 });
		expect(activeSlots(1, 4, 6)).toEqual({ first: 1, last: 3 });
	});

	it('marks no box past the last one, for a selection of a value longer than the code', () => {
		expect(activeSlots(4, 8, 6)).toEqual({ first: 4, last: 5 });
	});
});

describe('clickSelection', () => {
	it('selects the character a box holds', () => {
		expect(clickSelection(2, 2, 6)).toEqual({ start: 2, end: 3 });
	});

	it('puts the caret after the code for an empty box', () => {
		expect(clickSelection(4, 4, 2)).toEqual({ start: 2, end: 2 });
	});

	it('selects the characters of every box a drag crosses, either way', () => {
		expect(clickSelection(1, 4, 6)).toEqual({ start: 1, end: 5 });
		expect(clickSelection(4, 1, 6)).toEqual({ start: 1, end: 5 });
	});

	it('selects only the characters there are, for a drag onto empty boxes', () => {
		expect(clickSelection(1, 5, 3)).toEqual({ start: 1, end: 3 });
		expect(clickSelection(4, 5, 3)).toEqual({ start: 3, end: 3 });
	});
});

describe('slotAt', () => {
	const slots = [
		{ left: 0, right: 40 },
		{ left: 48, right: 88 },
		{ left: 96, right: 136 }
	];

	it('finds the box under x', () => {
		expect(slotAt(0, slots)).toBe(0);
		expect(slotAt(20, slots)).toBe(0);
		expect(slotAt(60, slots)).toBe(1);
		expect(slotAt(136, slots)).toBe(2);
	});

	it('finds the nearest box for x in a gap or beyond the boxes', () => {
		expect(slotAt(43, slots)).toBe(0);
		expect(slotAt(46, slots)).toBe(1);
		expect(slotAt(-10, slots)).toBe(0);
		expect(slotAt(500, slots)).toBe(2);
	});
});
