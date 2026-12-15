import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CommandFixture from '../fixtures/CommandFixture.svelte';
import { commands } from '../fixtures/commands.js';
import {
	elementIds,
	has,
	one as oneOf,
	serverElements,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof CommandFixture>> = {}) {
	const { body } = render(CommandFixture, {
		props: { label: 'Command', items: commands, ...props }
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);

	return {
		elements,
		one,
		label: () => one((element) => element.name === 'label'),
		input: () => one(has('role', 'combobox')),
		listbox: () => one(has('role', 'listbox')),
		options: () => elements.filter(has('role', 'option'))
	};
}

describe('Command on the server', () => {
	it('shows every item, with the first one active', () => {
		const { input, listbox, options } = renderOnServer();

		expect(texts(options())).toEqual([
			'New file',
			'Open file',
			'Copy',
			'Cut',
			'Paste',
			'Zoom in',
			'Zoom out'
		]);
		expect(input().attributes['aria-expanded']).toBe('true');
		expect(input().attributes['aria-activedescendant']).toBe(options()[0].attributes.id);
		expect(options().map((option) => option.attributes['aria-selected'])).toEqual([
			'true',
			'false',
			'false',
			'false',
			'false',
			'false',
			'false'
		]);
		expect(listbox().attributes).not.toHaveProperty('hidden');
	});

	it('shows only the items the query matches, in the input', () => {
		const { input, options } = renderOnServer({ query: 'zoom' });

		expect(input().attributes.value).toBe('zoom');
		expect(texts(options())).toEqual(['Zoom in', 'Zoom out']);
		expect(input().attributes['aria-activedescendant']).toBe(options()[0].attributes.id);
	});

	it('shows only the items a custom filter matches', () => {
		const { options } = renderOnServer({ withFilter: true, query: 'C' });

		expect(texts(options())).toEqual(['Copy', 'Cut']);
	});

	it('names each group by its heading', () => {
		const { elements, one } = renderOnServer();

		const groups = elements.filter(has('role', 'group'));
		expect(
			groups.map((group) => one(has('id', String(group.attributes['aria-labelledby']))).text.trim())
		).toEqual(['Edit', 'View']);
	});

	it('connects the label and listbox to the input', () => {
		const { label, input, listbox } = renderOnServer();

		expect(label().attributes.for).toBe(input().attributes.id);
		expect(input().attributes['aria-controls']).toBe(listbox().attributes.id);
		expect(listbox().attributes['aria-label']).toBe('Command');
	});

	it('marks disabled items', () => {
		const { one } = renderOnServer();

		expect(one((element) => element.text.trim() === 'Cut').attributes['aria-disabled']).toBe(
			'true'
		);
		expect(one((element) => element.text.trim() === 'Copy').attributes).not.toHaveProperty(
			'aria-disabled'
		);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2 });

		expect(elements.filter(has('role', 'combobox'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids.length).toBeGreaterThan(0);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('renders items through the item snippet', () => {
		const { elements } = renderOnServer({ withItem: true });

		expect(texts(elements.filter((element) => element.name === 'strong'))).toEqual([
			'New file',
			'Open file',
			'Copy',
			'Cut',
			'Paste',
			'Zoom in',
			'Zoom out'
		]);
	});

	it('hides the empty list and shows the empty message when nothing matches', () => {
		const { input, listbox, one } = renderOnServer({ withEmpty: true, query: 'xyz' });

		expect(listbox().attributes.hidden).toBeDefined();
		expect(input().attributes['aria-expanded']).toBe('false');
		expect(input().attributes).not.toHaveProperty('aria-activedescendant');
		expect(one(has('role', 'status')).text.trim()).toBe('No command for xyz');
	});

	it('renders the empty message’s live region, but not the message, while items match', () => {
		const { one } = renderOnServer({ withEmpty: true });

		expect(one(has('role', 'status')).text.trim()).toBe('');
	});

	it('uses a consumer id for the input and everything that references it', () => {
		const { label, input } = renderOnServer({ id: 'palette' });

		expect(input().attributes.id).toBe('palette');
		expect(label().attributes.for).toBe('palette');
	});

	it('puts other attributes on the input', () => {
		const { input } = renderOnServer({ spellcheck: false, 'data-test': 'palette' });

		expect(input().attributes).toMatchObject({ spellcheck: 'false', 'data-test': 'palette' });
	});
});
