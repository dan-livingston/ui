import { defineBrowserCommand } from '@vitest/browser-playwright';

/**
 * Types `text` into the focused element, one key every `delay` milliseconds. It runs as one
 * command, so the gaps between keys are the delay itself: no round trip to the test falls between
 * them, as it would between two `userEvent.keyboard` calls.
 */
export const typeSlowly = defineBrowserCommand<[string, number]>(async ({ page }, text, delay) => {
	await page.keyboard.type(text, { delay });
});

declare module 'vitest/browser' {
	interface BrowserCommands {
		typeSlowly: (text: string, delay: number) => Promise<void>;
	}
}
