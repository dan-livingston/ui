import { describe, expect, it } from 'vitest';
import { serverText } from '#lib/text-area/text-area.js';

describe('serverText', () => {
	it.each([
		['\nThanks!', '\n\nThanks!'],
		['\r\nThanks!', '\n\r\nThanks!'],
		['\n\nThanks!', '\n\n\nThanks!']
	])('doubles the leading line break of %j', (value, text) => {
		expect(serverText(value)).toBe(text);
	});

	it.each(['', 'Thanks!', 'Dear Ada,\nThanks!', ' \nThanks!', '\rThanks!'])(
		'leaves %j, which starts with no line break, as it is',
		(value) => {
			expect(serverText(value)).toBe(value);
		}
	);
});
