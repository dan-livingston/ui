import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SeparatorFixture from '../fixtures/SeparatorFixture.svelte';
import { has, hasAttribute, hasClass, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof SeparatorFixture>;

const renderElements = (props: FixtureProps = {}) =>
	serverElements(render(SeparatorFixture, { props }).body);

const separatorIn = (props: FixtureProps = {}) => one(renderElements(props), hasClass('separator'));

describe('Separator on the server', () => {
	it('renders a horizontal separator', () => {
		expect(separatorIn().attributes).toMatchObject({
			role: 'separator',
			'aria-orientation': 'horizontal'
		});
	});

	it('renders a vertical separator', () => {
		expect(separatorIn({ orientation: 'vertical' }).attributes).toMatchObject({
			role: 'separator',
			'aria-orientation': 'vertical'
		});
	});

	it('renders a decorative separator with no role', () => {
		const { attributes } = separatorIn({ decorative: true });

		expect(attributes).not.toHaveProperty('role');
		expect(attributes).not.toHaveProperty('aria-orientation');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(has('role', 'separator'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the separator', () => {
		expect(separatorIn({ 'aria-label': 'Actions', id: 'divider' }).attributes).toMatchObject({
			'aria-label': 'Actions',
			id: 'divider'
		});
	});
});
