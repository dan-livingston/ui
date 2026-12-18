import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import KbdFixture from '../fixtures/KbdFixture.svelte';
import { has, hasAttribute, hasClass, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof KbdFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(KbdFixture, { props: { keys: ['Ctrl', 'K'], ...props } }).body);

describe('Kbd on the server', () => {
	it('renders a kbd around a kbd for each key, with a space between them', () => {
		const elements = renderElements();
		const outer = one(elements, hasClass('kbd'));

		expect(outer.name).toBe('kbd');
		expect(outer.text).toBe('Ctrl K');
		expect(elements.filter(hasClass('key')).map(({ name, text }) => [name, text])).toEqual([
			['kbd', 'Ctrl'],
			['kbd', 'K']
		]);
	});

	it('renders a spoken name hidden beside a label hidden from screen readers', () => {
		const elements = renderElements({ keys: [{ label: '⌘', name: 'Command' }, 'K'] });

		expect(one(elements, has('aria-hidden', 'true')).text).toBe('⌘');
		expect(one(elements, hasAttribute('data-ui-visually-hidden')).text).toBe('Command');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(hasClass('kbd'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the outer kbd', () => {
		const elements = renderElements({ 'aria-hidden': 'true', id: 'shortcut' });

		expect(one(elements, hasClass('kbd')).attributes).toMatchObject({
			'aria-hidden': 'true',
			id: 'shortcut'
		});
	});
});
