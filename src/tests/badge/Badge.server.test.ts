import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import BadgeFixture from '../fixtures/BadgeFixture.svelte';
import { hasAttribute, hasClass, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof BadgeFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(BadgeFixture, { props }).body);

const badgeIn = (props: Partial<FixtureProps> = {}) =>
	one(renderElements(props), hasClass('badge'));

describe('Badge on the server', () => {
	it('renders a span with no role holding its label, neutral unless set', () => {
		const badge = badgeIn();

		expect(badge.name).toBe('span');
		expect(badge.text).toBe('In progress');
		expect(badge.attributes).not.toHaveProperty('role');
		expect(badge.attributes).toMatchObject({ 'data-variant': 'neutral' });
	});

	it.each(['accent', 'success', 'warning', 'danger'] as const)(
		'marks a %s badge with its variant',
		(variant) => {
			expect(badgeIn({ variant }).attributes).toMatchObject({ 'data-variant': variant });
		}
	);

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(hasClass('badge'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the span', () => {
		const badge = badgeIn({ id: 'status', title: 'Workflow status' });

		expect(badge.attributes).toMatchObject({ id: 'status', title: 'Workflow status' });
	});
});
