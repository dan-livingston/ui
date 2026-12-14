import { expect } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

/** Tabs to `target`, failing unless it then has focus, so a later key can't land elsewhere. */
export async function focusByTab(target: Locator): Promise<void> {
	// The test frame only takes keyboard focus once the page has been focused.
	window.focus();
	await userEvent.tab();
	await expectFocus(target);
}

/** Expects `target` to have focus, also inside a shadow root. */
export async function expectFocus(target: Locator): Promise<void> {
	const root = target.element().getRootNode();
	// Inside a shadow root the document's active element is the host; the root knows what has focus.
	if (root instanceof ShadowRoot)
		await expect.poll(() => root.activeElement).toBe(target.element());
	else await expect.element(target).toHaveFocus();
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

/**
 * Tabs once from the page, failing unless focus then lands inside `container`, for a composite
 * widget whose tab stop is one of its items.
 */
export async function tabInto(container: Locator): Promise<void> {
	await userEvent.tab();
	expect(container.element().contains(document.activeElement)).toBe(true);
}
