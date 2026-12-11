import { describe, expect, it } from 'vitest';
import '#lib/styles/tokens.css';
import { resolvedHue } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

const tint = 'color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg))';

describe('tokens', () => {
	it('keeps the accent hue when tinting the gray light background with it', () => {
		expect(resolvedHue(tint, 'light')).toBeCloseTo(
			resolvedHue('var(--ui-color-accent)', 'light'),
			-1
		);
	});

	it('keeps an overridden accent hue when tinting the gray light background with it', () => {
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		expect(resolvedHue(tint, 'light')).toBeCloseTo(140, -1);
	});
});
