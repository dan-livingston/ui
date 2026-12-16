import { describe, expect, it } from 'vitest';
import { initialsOf } from '#lib/avatar/avatar.js';

describe('initialsOf', () => {
	it.each([
		['Ada Lovelace', 'AL'],
		['Grace Brewster Murray Hopper', 'GH'],
		['Hypatia', 'H'],
		['  ada   lovelace  ', 'AL'],
		['Ada\tLovelace', 'AL'],
		['', ''],
		['   ', '']
	])('takes the first and last words’ first letters from %j', (name, initials) => {
		expect(initialsOf(name)).toBe(initials);
	});

	it.each([
		['Ada - Lovelace', 'AL'],
		['(Ada) Lovelace', 'AL'],
		['Ada Lovelace —', 'AL'],
		['— ada', 'A'],
		['-', '']
	])('skips words with no letter, and punctuation before one, in %j', (name, initials) => {
		expect(initialsOf(name)).toBe(initials);
	});

	it('takes digits as letters', () => {
		expect(initialsOf('Team 42')).toBe('T4');
	});

	it('keeps a letter with a combining mark whole', () => {
		expect(initialsOf('émile zola')).toBe('ÉZ');
	});

	it('takes letters from scripts without case as they are', () => {
		expect(initialsOf('山田 太郎')).toBe('山太');
		expect(initialsOf('김민수')).toBe('김');
	});
});
