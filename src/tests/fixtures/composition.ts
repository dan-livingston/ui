import type { Locator } from 'vitest/browser';

/**
 * Presses `key` on `field` during an input method's composition, returning the event. No user
 * action Playwright can produce composes text, so the keydown is dispatched.
 */
export function pressWhileComposing(field: Locator, key: string): KeyboardEvent {
	const event = new KeyboardEvent('keydown', {
		key,
		isComposing: true,
		bubbles: true,
		cancelable: true
	});
	field.element().dispatchEvent(event);
	return event;
}
