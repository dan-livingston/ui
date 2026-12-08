import { defineBrowserCommand } from '@vitest/browser-playwright';

type ColorScheme = 'light' | 'dark';

/** Emulates the OS color scheme (`prefers-color-scheme`) for the page the tests run in. */
export const emulateColorScheme = defineBrowserCommand<[ColorScheme]>(
	async ({ page }, colorScheme) => {
		await page.emulateMedia({ colorScheme });
	}
);

declare module 'vitest/browser' {
	interface BrowserCommands {
		emulateColorScheme: (colorScheme: ColorScheme) => Promise<void>;
	}
}
