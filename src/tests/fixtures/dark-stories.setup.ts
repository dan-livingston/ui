import { afterEach, expect } from 'vitest';

// The `storybook-dark` pass is only worth running if stories render dark: fail rather than silently
// repeat the light pass when the OS emulation or the preview's color-scheme stops reaching them.
afterEach(() => {
	expect(matchMedia('(prefers-color-scheme: dark)').matches).toBe(true);
	expect(getComputedStyle(document.documentElement).colorScheme).toBe('light dark');
});
