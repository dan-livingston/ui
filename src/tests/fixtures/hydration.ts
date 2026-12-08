import { flushSync, hydrate, unmount, type Component } from 'svelte';
import { beforeAll, expect, onTestFinished, vi } from 'vitest';
import { commands } from 'vitest/browser';

type Props = Record<string, unknown>;

const elementsIn = (form: HTMLFormElement) => [...form.querySelectorAll('*')];

/**
 * What hydration must leave alone: every element's attributes and own text, and each field's
 * value. Svelte moves an input's `value` attribute into the property, so values are compared
 * through the property.
 */
const snapshot = (form: HTMLFormElement) => ({
	elements: elementsIn(form).map((element) => ({
		name: element.localName,
		attributes: [...element.attributes]
			.filter((attribute) => attribute.name !== 'value')
			.map((attribute) => `${attribute.name}=${attribute.value}`)
			.sort(),
		text: [...element.childNodes]
			.filter((node) => node.nodeType === Node.TEXT_NODE)
			.map((node) => node.textContent)
			.join('')
	})),
	values: [...form.elements].map((field) => (field as HTMLInputElement).value)
});

/** Renders the module at `modulePath` on the server once before the tests in the current suite. */
export function warmUpServerRender(modulePath: string, props: Props = {}): void {
	// The first server render compiles the SSR module graph, which under a full run's load can
	// outlast one test's timeout.
	beforeAll(() => commands.renderOnServer(modulePath, props), 60_000);
}

/**
 * Renders `component`, found at the URL path `modulePath`, on the server, puts its HTML in a form
 * on the page and hydrates it, running the effects hydration schedules, and spying on the console
 * for Svelte's hydration warnings. `props` must be serializable.
 */
export async function hydrateFromServer<P extends Props>(
	component: Component<P>,
	modulePath: string,
	props: P
) {
	const form = document.body.appendChild(document.createElement('form'));
	form.innerHTML = await commands.renderOnServer(modulePath, props);
	const elements = elementsIn(form);
	const served = snapshot(form);

	const warn = vi.spyOn(console, 'warn');
	const error = vi.spyOn(console, 'error');
	const app = hydrate(component, { target: form, props });
	flushSync();
	onTestFinished(() => {
		void unmount(app);
		form.remove();
		warn.mockRestore();
		error.mockRestore();
	});

	return { form, elements, served, warn, error };
}

/**
 * Asserts that hydrating adopted the server's DOM: the same nodes, nothing logged, and every
 * attribute, text and value unchanged.
 */
export function expectAdopted({
	form,
	elements,
	served,
	warn,
	error
}: Awaited<ReturnType<typeof hydrateFromServer>>): void {
	const after = elementsIn(form);
	expect(after).toHaveLength(elements.length);
	after.forEach((element, index) => expect(element).toBe(elements[index]));
	expect(warn).not.toHaveBeenCalled();
	expect(error).not.toHaveBeenCalled();
	// Svelte rewrites attributes, text and values the client computes differently without a warning.
	expect(snapshot(form)).toEqual(served);
}
