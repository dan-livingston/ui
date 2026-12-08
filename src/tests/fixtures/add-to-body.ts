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
