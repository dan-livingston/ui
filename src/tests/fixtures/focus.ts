import { expect } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

/** Tabs to `target`, failing unless it then has focus, so a later key can't land elsewhere. */
export async function focusByTab(target: Locator): Promise<void> {
	// The test frame only takes keyboard focus once the page has been focused.
	window.focus();
	await userEvent.tab();
	await expect.element(target).toHaveFocus();
}
