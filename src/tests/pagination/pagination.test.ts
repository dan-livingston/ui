import { describe, expect, it } from 'vitest';
import {
	clampPage,
	lastPage,
	pageNumberFormat,
	paginationEntries
} from '#lib/pagination/pagination.js';

const entries = (page: number, count: number, siblingCount = 1, boundaryCount = 1) =>
	paginationEntries(page, count, { siblingCount, boundaryCount });

describe('lastPage', () => {
	it('is the page count', () => {
		expect(lastPage(12)).toBe(12);
	});

	it('is 1 for fewer than one page', () => {
		expect(lastPage(0)).toBe(1);
		expect(lastPage(-3)).toBe(1);
	});

	it('drops a fraction of a page', () => {
		expect(lastPage(4.7)).toBe(4);
	});
});

describe('clampPage', () => {
	it('keeps a page in range', () => {
		expect(clampPage(3, 10)).toBe(3);
	});

	it('moves a page before the first onto the first', () => {
		expect(clampPage(0, 10)).toBe(1);
		expect(clampPage(-2, 10)).toBe(1);
	});

	it('moves a page past the last onto the last', () => {
		expect(clampPage(11, 10)).toBe(10);
	});

	it('moves any page onto 1 when there are no pages', () => {
		expect(clampPage(4, 0)).toBe(1);
	});

	it('drops a fraction of a page', () => {
		expect(clampPage(2.9, 10)).toBe(2);
	});
});

describe('paginationEntries', () => {
	it('shows every page when they all fit', () => {
		expect(entries(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
		expect(entries(4, 5)).toEqual([1, 2, 3, 4, 5]);
	});

	it('shows a single page when there are none', () => {
		expect(entries(1, 0)).toEqual([1]);
	});

	it('shows the first pages and a gap before the last near the start', () => {
		expect(entries(1, 10)).toEqual([1, 2, 3, 4, 5, 'end-ellipsis', 10]);
		expect(entries(4, 10)).toEqual([1, 2, 3, 4, 5, 'end-ellipsis', 10]);
	});

	it('shows the current page between two gaps in the middle', () => {
		expect(entries(5, 10)).toEqual([1, 'start-ellipsis', 4, 5, 6, 'end-ellipsis', 10]);
		expect(entries(6, 10)).toEqual([1, 'start-ellipsis', 5, 6, 7, 'end-ellipsis', 10]);
	});

	it('shows a gap after the first page and the last pages near the end', () => {
		expect(entries(7, 10)).toEqual([1, 'start-ellipsis', 6, 7, 8, 9, 10]);
		expect(entries(10, 10)).toEqual([1, 'start-ellipsis', 6, 7, 8, 9, 10]);
	});

	it('shows a page in place of a gap that would hide only it', () => {
		expect(entries(4, 8)).toEqual([1, 2, 3, 4, 5, 'end-ellipsis', 8]);
		expect(entries(5, 8)).toEqual([1, 'start-ellipsis', 4, 5, 6, 7, 8]);
	});

	it('gives every page of a long list the same number of entries', () => {
		const lengths = Array.from({ length: 30 }, (_, index) => entries(index + 1, 30).length);

		expect(new Set(lengths)).toEqual(new Set([7]));
	});

	it('shows the current page wherever it is', () => {
		for (let page = 1; page <= 30; page++) {
			expect(entries(page, 30)).toContain(page);
		}
	});

	it('shows more pages beside the current one with a larger siblingCount', () => {
		expect(entries(10, 20, 2)).toEqual([1, 'start-ellipsis', 8, 9, 10, 11, 12, 'end-ellipsis', 20]);
	});

	it('shows only the current page between the gaps with no siblings', () => {
		expect(entries(10, 20, 0)).toEqual([1, 'start-ellipsis', 10, 'end-ellipsis', 20]);
	});

	it('shows more pages at each end with a larger boundaryCount', () => {
		expect(entries(10, 20, 1, 2)).toEqual([
			1,
			2,
			'start-ellipsis',
			9,
			10,
			11,
			'end-ellipsis',
			19,
			20
		]);
	});

	it('shows no end pages with no boundaries', () => {
		expect(entries(1, 20, 1, 0)).toEqual([1, 2, 3, 4, 'end-ellipsis']);
		expect(entries(10, 20, 1, 0)).toEqual(['start-ellipsis', 9, 10, 11, 'end-ellipsis']);
		expect(entries(20, 20, 1, 0)).toEqual(['start-ellipsis', 17, 18, 19, 20]);
	});

	it('treats negative or fractional counts of siblings and boundaries as whole ones', () => {
		expect(entries(10, 20, -1, 1.5)).toEqual(entries(10, 20, 0, 1));
	});

	it('places a page out of range at the nearest end', () => {
		expect(entries(0, 10)).toEqual(entries(1, 10));
		expect(entries(99, 10)).toEqual(entries(10, 10));
	});
});

describe('pageNumberFormat', () => {
	it('writes page numbers in the locale’s digits', () => {
		expect(pageNumberFormat('en-US')(12)).toBe('12');
		expect(pageNumberFormat('ar-EG')(12)).toBe('١٢');
	});

	it('writes page numbers without grouping, as they name pages rather than count them', () => {
		expect(pageNumberFormat('en-US')(2498)).toBe('2498');
		expect(pageNumberFormat('ar-EG')(2498)).toBe('٢٤٩٨');
	});
});
