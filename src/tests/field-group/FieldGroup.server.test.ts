import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import FieldGroupFixture from '../fixtures/FieldGroupFixture.svelte';
import { hasClass, isTag, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof FieldGroupFixture>;

const renderElements = (props: FixtureProps = {}) =>
	serverElements(render(FieldGroupFixture, { props }).body);

const groupIn = (props: FixtureProps = {}) => one(renderElements(props), hasClass('field-group'));

describe('FieldGroup on the server', () => {
	it('renders a div with no role, stacking its fields, without a legend', () => {
		const group = groupIn();

		expect(group.name).toBe('div');
		expect(group.attributes).not.toHaveProperty('role');
		expect(group.attributes).toMatchObject({ 'data-layout': 'stack' });
		expect(group.text).toContain('Message');
	});

	it('renders a fieldset with its legend first, with a legend', () => {
		const elements = renderElements({ legend: 'Contact' });
		const group = one(elements, hasClass('field-group'));

		expect(group.name).toBe('fieldset');
		expect(one(elements, isTag('legend')).text).toBe('Contact');
		expect(elements.indexOf(one(elements, isTag('legend')))).toBe(elements.indexOf(group) + 1);
	});

	it('renders the columns layout', () => {
		expect(groupIn({ layout: 'columns' }).attributes).toMatchObject({ 'data-layout': 'columns' });
	});

	it('renders the actions after the fields', () => {
		const elements = renderElements({ withActions: true });
		const actions = one(elements, hasClass('actions'));

		expect(actions.text).toContain('Send');
		expect(elements.indexOf(actions)).toBeGreaterThan(
			elements.indexOf(one(elements, isTag('textarea')))
		);
	});

	it('renders no actions row without actions', () => {
		expect(renderElements().filter(hasClass('actions'))).toEqual([]);
	});

	it('renders two instances, each with its own fields', () => {
		const elements = renderElements({ copies: 2, legend: 'Contact' });

		expect(elements.filter(isTag('fieldset'))).toHaveLength(2);
		const ids = elements.flatMap(({ attributes }) => (attributes.id ? [attributes.id] : []));
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the group', () => {
		expect(groupIn({ 'aria-describedby': 'hint', id: 'contact' }).attributes).toMatchObject({
			'aria-describedby': 'hint',
			id: 'contact'
		});
	});
});
