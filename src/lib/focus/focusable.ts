const focusableSelector = [
	'a[href]',
	'area[href]',
	'button',
	'input:not([type="hidden"])',
	'select',
	'textarea',
	'iframe',
	'summary',
	'audio[controls]',
	'video[controls]',
	'[tabindex]',
	'[contenteditable]:not([contenteditable="false"])'
].join(', ');

/**
 * The elements in `root` that can take focus, in document order, whether or not they're in the tab
 * order: those of a focusable kind that aren't disabled or inert. Callers drop the ones their
 * context can't reach, such as hidden ones.
 */
export function focusableElements(root: ParentNode): HTMLElement[] {
	return [...root.querySelectorAll<HTMLElement>(focusableSelector)].filter(
		(element) => !element.matches(':disabled') && !element.closest('[inert]')
	);
}

/**
 * Whether a focusable element is in the tab order. Without a tabindex attribute it always is, though
 * the tabIndex property can say -1: for an editable region, as the HTML spec has it, and in WebKit
 * for `<video controls>`.
 */
export const inTabOrder = (element: HTMLElement) =>
	!element.hasAttribute('tabindex') || element.tabIndex >= 0;

/**
 * The element inside `container` that has focus, if any. Reads its root's active element, which
 * holds inside a shadow root and while the document itself isn't focused, unlike `:focus`.
 */
export function focusedIn(container: Element): HTMLElement | undefined {
	const active = (container.getRootNode() as Document | ShadowRoot).activeElement;
	return active instanceof HTMLElement && container.contains(active) ? active : undefined;
}

/**
 * Whether a `focusout` or `blur` takes focus out of `container`: to an element outside it, or out of
 * the page. Focus that has no related target yet stays inside is the window losing focus, as on
 * switching apps, which comes back to the same place, so it hasn't left. Focus moving within the
 * page has already left by the time the event fires.
 */
export function focusLeft(event: FocusEvent, container: Element): boolean {
	if (container.contains(event.relatedTarget as Node | null)) return false;
	return focusedIn(container) === undefined;
}

/**
 * Fields that use navigation keys themselves, as the browser handles them, to move a caret or change
 * the value: arrows in every one, and Home, End and the Page keys in most. A composite widget
 * around one leaves its own navigation keys to the field.
 */
export const keyHandlingField =
	'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="reset"], [type="submit"]), select, textarea, [contenteditable]:not([contenteditable="false"])';
