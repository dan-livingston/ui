import type { Attachment } from 'svelte/attachments';

/**
 * Puts a scroller in the tab order while its content overflows it, so the keyboard can scroll it,
 * and gives it `attributes` for that time too, such as a role and name. Chrome and Firefox make
 * any scroller with nothing focusable inside a tab stop themselves; Safari doesn't, and none does
 * so for a scroller holding a control, such as a table's sort button. An attribute whose value is
 * undefined is left off.
 */
export function keyboardScrollable(
	attributes: Record<string, string | undefined> = {}
): Attachment<HTMLElement> {
	return (scroller) => {
		const update = () => {
			const { clientWidth: width, clientHeight: height } = scroller;
			// A collapsed scroller has no room to scroll in, though its content overflows it.
			const open = width > 0 && height > 0;
			const overflows = scroller.scrollHeight > height || scroller.scrollWidth > width;
			const scrollable = open && overflows;
			if (scrollable) scroller.tabIndex = 0;
			else scroller.removeAttribute('tabindex');
			for (const [name, value] of Object.entries(attributes)) {
				if (scrollable && value !== undefined) scroller.setAttribute(name, value);
				else scroller.removeAttribute(name);
			}
		};
		// The scroller's own box changes as its container does, its children's as the content does.
		const resized = new ResizeObserver(update);
		const observe = () => {
			resized.disconnect();
			for (const element of [scroller, ...scroller.children]) resized.observe(element);
		};
		const replaced = new MutationObserver(observe);
		replaced.observe(scroller, { childList: true });
		observe();
		update();
		return () => {
			resized.disconnect();
			replaced.disconnect();
		};
	};
}
