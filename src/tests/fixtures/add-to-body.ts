import { onTestFinished } from 'vitest';

/** Parses `html`, appends its first element to the body until the current test finishes, and returns it. */
export function addToBody(html: string): Element {
	const template = document.createElement('template');
	template.innerHTML = html;
	const element = template.content.firstElementChild!;
	document.body.append(element);
	onTestFinished(() => {
		element.remove();
	});
	return element;
}

/**
 * A container to render into, with room on every side. A tooltip that shows on focus, such as a
 * copy button's, otherwise lands under the pointer between mousedown and mouseup where there's no
 * room beside its trigger, and the click misses the trigger.
 */
export const roomyTarget = () => addToBody('<div style="padding: 20vh 30vw"></div>') as HTMLElement;
