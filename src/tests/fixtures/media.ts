import { defineBrowserCommand } from '@vitest/browser-playwright';

type MediaOptions = {
	colorScheme?: 'light' | 'dark';
	forcedColors?: 'active' | 'none';
	reducedMotion?: 'reduce' | 'no-preference';
};

/**
 * Emulates media features, such as the OS color scheme (`prefers-color-scheme`), forced colors
 * (Windows High Contrast) or `prefers-reduced-motion`, for the page the tests run in.
 */
export const emulateMedia = defineBrowserCommand<[MediaOptions]>(async ({ page }, options) => {
	await page.emulateMedia(options);
});

declare module 'vitest/browser' {
	interface BrowserCommands {
		emulateMedia: (options: MediaOptions) => Promise<void>;
	}
}
