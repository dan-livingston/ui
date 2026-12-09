import type { Locator } from 'vitest/browser';

/** The element `control`'s `aria-controls` names, or `null` when no element has that ID. */
export function controlledBy(control: Locator): HTMLElement | null {
	return document.getElementById(control.element().getAttribute('aria-controls') ?? '');
}
