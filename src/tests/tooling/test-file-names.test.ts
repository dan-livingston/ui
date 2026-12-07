import { globSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('test file names', () => {
	it('finds tests to check', () => {
		expect(globSync('src/**/*.test.ts').length).toBeGreaterThan(0);
	});

	// Vitest only collects `*.test.*`, so a `*.spec.*` file would be silently skipped.
	it('names every test file *.test.*, never *.spec.*', () => {
		expect(globSync('src/**/*.spec.*')).toEqual([]);
	});
});
