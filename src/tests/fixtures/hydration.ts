import { flushSync, hydrate, unmount, type Component } from 'svelte';
import { beforeAll, expect, onTestFinished, vi } from 'vitest';
import { commands } from 'vitest/browser';

type Props = Record<string, unknown>;

const elementsIn = (form: HTMLFormElement) => [...form.querySelectorAll('*')];

/**
 * What hydration must leave alone: every element's attributes and own text, and each field's
 * value and checked state. Svelte moves an input's `value` and `checked` attributes, and a
 * textarea's text, into their properties, so those are compared through the properties.
 */
const snapshot = (form: HTMLFormElement) => ({
	elements: elementsIn(form).map((element) => ({
		name: element.localName,
		attributes: [...element.attributes]
			.filter((attribute) => attribute.name !== 'value' && attribute.name !== 'checked')
			.map((attribute) => `${attribute.name}=${attribute.value}`)
			.sort(),
		text: (element.localName === 'textarea' ? [] : [...element.childNodes])
			.filter((node) => node.nodeType === Node.TEXT_NODE)
			.map((node) => node.textContent)
			.join('')
	})),
	values: [...form.elements].map((field) => {
		const { value, checked } = field as HTMLInputElement;
		return { value, checked };
	})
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
 * for Svelte's hydration warnings. `props` must be serializable. `beforeHydrate` runs between, for
 * what happens on the page before JavaScript loads, such as an image loading.
 */
export async function hydrateFromServer<P extends Props>(
	component: Component<P>,
	modulePath: string,
	props: P,
	beforeHydrate?: (form: HTMLFormElement) => Promise<void>
) {
	const form = document.body.appendChild(document.createElement('form'));
	form.innerHTML = await commands.renderOnServer(modulePath, props);
	await beforeHydrate?.(form);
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

type Snapshot = ReturnType<typeof snapshot>;

/** `snapshot` without the attributes `names`. */
const without = (names: readonly string[], { elements, values }: Snapshot): Snapshot => ({
	elements: elements.map((element) => ({
		...element,
		attributes: element.attributes.filter(
			(attribute) => !names.some((name) => attribute.startsWith(`${name}=`))
		)
	})),
	values
});

/**
 * Asserts that hydrating adopted the server's DOM: the same nodes, nothing logged, and every
 * attribute, text and value unchanged. `except` names attributes the component changes once it
 * mounts, by design, which a test of its own covers.
 */
export function expectAdopted(
	{ form, elements, served, warn, error }: Awaited<ReturnType<typeof hydrateFromServer>>,
	{ except = [] }: { except?: readonly string[] } = {}
): void {
	const after = elementsIn(form);
	expect(after).toHaveLength(elements.length);
	after.forEach((element, index) => expect(element).toBe(elements[index]));
	expect(warn).not.toHaveBeenCalled();
	expect(error).not.toHaveBeenCalled();
	// Svelte rewrites attributes, text and values the client computes differently without a warning.
	expect(without(except, snapshot(form))).toEqual(without(except, served));
}
