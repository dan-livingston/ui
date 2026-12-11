import { expect } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

/** Tabs to `target`, failing unless it then has focus, so a later key can't land elsewhere. */
export async function focusByTab(target: Locator): Promise<void> {
	// The test frame only takes keyboard focus once the page has been focused.
	window.focus();
	await userEvent.tab();
	await expect.element(target).toHaveFocus();
}

/**
 * Tabs forward from the page, up to `maxTabs` times, until `target` has focus, as a keyboard user
 * does past whatever comes first, failing unless it then has focus.
 */
export async function tabTo(target: Locator, maxTabs = 10): Promise<void> {
	for (let tab = 0; tab < maxTabs && document.activeElement !== target.element(); tab++) {
		await userEvent.tab();
	}
	await expect.element(target).toHaveFocus();
}
