import { expect, onTestFinished } from 'vitest';
import { commands } from 'vitest/browser';
import { colorSchemeStorageKey } from '#lib';
import { resolvedColor } from './system-colors.js';

/** Emulates an OS in `scheme` until the current test finishes, waiting until the page sees it. */
export async function emulateColorScheme(scheme: 'light' | 'dark'): Promise<void> {
	await commands.emulateMedia({ colorScheme: scheme });
	onTestFinished(() => commands.emulateMedia({ colorScheme: 'light' }));
	await expect.poll(() => matchMedia(`(prefers-color-scheme: ${scheme})`).matches).toBe(true);
}

/** The scheme the page shows: which half of a `light-dark()` color it resolves to. */
export const shownScheme = () =>
	resolvedColor('light-dark(rgb(255, 255, 255), rgb(0, 0, 0))') === 'rgb(0, 0, 0)'
		? 'dark'
		: 'light';

/** Forgets the saved color scheme and clears `:root`'s, for a test that chooses one to leave none behind. */
export function resetColorScheme(): void {
	localStorage.removeItem(colorSchemeStorageKey);
	document.documentElement.style.colorScheme = '';
}
