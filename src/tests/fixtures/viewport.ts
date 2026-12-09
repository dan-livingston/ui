import { onTestFinished } from 'vitest';
import { page } from 'vitest/browser';

/** The browser runner's default viewport, which every test starts from. */
const defaultViewport = { width: 414, height: 896 } as const;

/** Resizes the viewport, and puts back the default once the current test finishes. */
export async function resizeViewport(width: number, height: number): Promise<void> {
	onTestFinished(() => page.viewport(defaultViewport.width, defaultViewport.height));
	await page.viewport(width, height);
}
