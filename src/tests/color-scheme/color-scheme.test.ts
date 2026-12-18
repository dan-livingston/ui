import { describe, expect, it } from 'vitest';
import { createColorScheme, savedColorScheme } from '#lib/color-scheme/color-scheme.svelte.js';

// Node has no page storage to read, as on the server.
describe('on the server', () => {
	it('reads system as the saved choice', () => {
		expect(savedColorScheme()).toBe('system');
	});

	it('creates a color scheme at system, and restores system', () => {
		const scheme = createColorScheme();
		expect(scheme.choice).toBe('system');
		scheme.restore();
		expect(scheme.choice).toBe('system');
	});
});
