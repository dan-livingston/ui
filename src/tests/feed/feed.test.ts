import { describe, expect, it } from 'vitest';
import { articleIndexForKey, setSizeOf, wantsMore } from '#lib/feed/feed.js';

describe('articleIndexForKey', () => {
	it('moves to the next and previous article with Page Down and Page Up', () => {
		expect(articleIndexForKey(3, 0, 'PageDown')).toBe(1);
		expect(articleIndexForKey(3, 2, 'PageUp')).toBe(1);
	});

	it('stops at the first and last article', () => {
		expect(articleIndexForKey(3, 2, 'PageDown')).toBeUndefined();
		expect(articleIndexForKey(3, 0, 'PageUp')).toBeUndefined();
	});

	it('moves to the first article with Page Down from outside every article', () => {
		expect(articleIndexForKey(3, -1, 'PageDown')).toBe(0);
		expect(articleIndexForKey(3, -1, 'PageUp')).toBeUndefined();
	});

	it('ignores other keys', () => {
		expect(articleIndexForKey(3, 0, 'ArrowDown')).toBeUndefined();
		expect(articleIndexForKey(3, 1, 'Home')).toBeUndefined();
	});
});

describe('setSizeOf', () => {
	it('is the total when known and -1 when not', () => {
		expect(setSizeOf(12)).toBe(12);
		expect(setSizeOf(0)).toBe(0);
		expect(setSizeOf(undefined)).toBe(-1);
	});
});

describe('wantsMore', () => {
	it('wants more until the feed holds the total', () => {
		expect(wantsMore(3, 4, false)).toBe(true);
		expect(wantsMore(4, 4, false)).toBe(false);
		expect(wantsMore(5, 4, false)).toBe(false);
	});

	it('always wants more while the total is unknown', () => {
		expect(wantsMore(100, undefined, false)).toBe(true);
	});

	it('wants nothing while busy', () => {
		expect(wantsMore(3, 4, true)).toBe(false);
		expect(wantsMore(3, undefined, true)).toBe(false);
	});
});
