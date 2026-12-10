import type { ElementEvent } from '../events/composed.js';

/**
 * Moves focus between the elements `selector` matches within the handler's element, or that it
 * returns given that element, for a key pressed on one of them: to the index `indexFor` gives from
 * that element's index. Returns the index focused, or undefined when focus stays. Keys held with Alt, Control or Meta, and keys
 * `indexFor` gives no index for, are left to the browser.
 */
export function focusForKey(
	event: ElementEvent<KeyboardEvent, HTMLElement>,
	selector: string | ((container: HTMLElement) => HTMLElement[]),
	indexFor: (from: number, key: string) => number | undefined
): number | undefined {
	// Modified arrows belong to the browser and assistive technology, such as Alt+Left for back.
	if (event.altKey || event.ctrlKey || event.metaKey) return undefined;

	const container = event.currentTarget;
	const elements =
		typeof selector === 'string'
			? [...container.querySelectorAll<HTMLElement>(selector)]
			: selector(container);
	const from = elements.indexOf(event.target as HTMLElement);
	if (from === -1) return undefined;

	const to = indexFor(from, event.key);
	if (to === undefined || to === -1) return undefined;

	event.preventDefault();
	elements[to].focus();
	return to;
}
