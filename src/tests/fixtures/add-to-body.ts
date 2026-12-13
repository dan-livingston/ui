import { onTestFinished } from 'vitest';
import { cleanup } from 'vitest-browser-svelte';

/** Parses `html`, appends its first element to the body until the current test finishes, and returns it. */
export function addToBody(html: string): Element {
	const template = document.createElement('template');
	template.innerHTML = html;
	const element = template.content.firstElementChild!;
	document.body.append(element);
	onTestFinished(() => {
		// vitest-browser-svelte unmounts only before the next test, so a component rendered here would
		// otherwise stay mounted in a detached element, where an effect such as one following the
		// viewport, which the test's own cleanup resets, could call a method that throws there.
		cleanup();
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

/**
 * Buttons named Before and After on the page, with a container between them to render into, so
 * a test can Tab into and out of what it renders there.
 */
export function betweenButtons(): HTMLElement {
	addToBody('<button type="button">Before</button>');
	const target = addToBody('<div></div>') as HTMLElement;
	addToBody('<button type="button">After</button>');
	return target;
}

/** A shadow root on the page, with a container inside it to render into. */
export function shadowTarget(): { shadow: ShadowRoot; target: HTMLElement } {
	const shadow = addToBody('<div></div>').attachShadow({ mode: 'open' });
	const target = shadow.appendChild(document.createElement('div'));
	return { shadow, target };
}
