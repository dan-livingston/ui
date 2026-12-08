import { defineBrowserCommand } from '@vitest/browser-playwright';

type ForcedColors = 'active' | 'none';

/** Emulates `forced-colors` (Windows High Contrast) for the page the tests run in. */
export const emulateForcedColors = defineBrowserCommand<[ForcedColors]>(
	async ({ page }, forcedColors) => {
		await page.emulateMedia({ forcedColors });
	}
);

declare module 'vitest/browser' {
	interface BrowserCommands {
		emulateForcedColors: (forcedColors: ForcedColors) => Promise<void>;
	}
}
