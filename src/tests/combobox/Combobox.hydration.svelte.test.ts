import { flushSync, hydrate, unmount, type ComponentProps } from 'svelte';
import { beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import ComboboxFixture from '../fixtures/ComboboxFixture.svelte';
import { fruits } from '../fixtures/fruits.js';

type FixtureProps = ComponentProps<typeof ComboboxFixture>;

const fixturePath = new URL('../fixtures/ComboboxFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Fruit', options: fruits, name: 'fruit' };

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

/**
 * Renders the fixture on the server, puts its HTML in a form on the page and hydrates it, running
 * the effects hydration schedules, and spying on the console for Svelte's hydration warnings.
 */
async function hydrateFromServer(overrides: Partial<FixtureProps> = {}) {
	const props: FixtureProps = { ...baseProps, ...overrides };
	const form = document.body.appendChild(document.createElement('form'));
	form.innerHTML = await commands.renderOnServer(fixturePath, props);
	const elements = elementsIn(form);
	const served = snapshot(form);

	const warn = vi.spyOn(console, 'warn');
	const error = vi.spyOn(console, 'error');
	const app = hydrate(ComboboxFixture, { target: form, props });
	flushSync();
	onTestFinished(() => {
		void unmount(app);
		form.remove();
		warn.mockRestore();
		error.mockRestore();
	});

	return { form, elements, served, warn, error };
}

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a selected value': { value: 'apricot' },
	'with a description and error': { description: 'Pick one', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick one',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'when required': { required: true },
	'tied to a named form': { form: 'order' },
	'when disabled': { disabled: true },
	'with an option snippet': { withOption: true },
	'with an empty snippet and no options': { withEmpty: true, options: [] },
	'with a consumer id': { id: 'fruit-input' },
	'with other attributes': { spellcheck: false, 'data-test': 'fruit' },
	'as two instances': { copies: 2, description: 'Pick one', error: 'Required' }
};

describe('Combobox hydration', () => {
	// The first server render compiles the SSR module graph, which under a full run's load can
	// outlast one test's timeout.
	beforeAll(() => commands.renderOnServer(fixturePath, baseProps), 60_000);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const { form, elements, served, warn, error } = await hydrateFromServer(overrides);

			expect(page.getByRole('combobox').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			const after = elementsIn(form);
			expect(after).toHaveLength(elements.length);
			after.forEach((element, index) => expect(element).toBe(elements[index]));
			expect(warn).not.toHaveBeenCalled();
			expect(error).not.toHaveBeenCalled();
			// Svelte rewrites attributes, text and values the client computes differently without a warning.
			expect(snapshot(form)).toEqual(served);
		}
	);

	it('keeps the label and listbox connected to the input', async () => {
		await hydrateFromServer();

		const input = page.getByRole('combobox', { name: 'Fruit' });
		const listbox = page.getByRole('listbox', { name: 'Fruit', includeHidden: true });
		await expect.element(input).toHaveAttribute('aria-controls', listbox.element().id);
	});

	it('submits the option chosen after hydrating', async () => {
		const { form } = await hydrateFromServer();

		await userEvent.click(page.getByRole('combobox', { name: 'Fruit' }));
		await userEvent.click(page.getByRole('option', { name: 'Apricot' }));

		await expect.poll(() => new FormData(form).get('fruit')).toBe('apricot');
	});
});
