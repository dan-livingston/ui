import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import HiddenConstraintFixture from '../fixtures/HiddenConstraintFixture.svelte';
import { hasAttribute, one, serverElements } from '../fixtures/server-html.js';

function constraintOnServer(props: Partial<ComponentProps<typeof HiddenConstraintFixture>> = {}) {
	const { body } = render(HiddenConstraintFixture, { props });
	return one(serverElements(body), hasAttribute('required'));
}

describe('HiddenConstraint on the server', () => {
	it('renders a required input kept out of focus, the accessibility tree and submission', () => {
		const constraint = constraintOnServer({ value: 'apple' });

		expect(constraint.name).toBe('input');
		expect(constraint.attributes).toMatchObject({
			tabindex: '-1',
			'aria-hidden': 'true',
			autocomplete: 'off',
			value: 'apple'
		});
		expect(constraint.attributes).toHaveProperty('data-ui-hidden-constraint');
		expect(constraint.attributes).not.toHaveProperty('name');
		expect(constraint.attributes).not.toHaveProperty('disabled');
	});

	it('renders empty without a value', () => {
		expect(constraintOnServer().attributes.value ?? '').toBe('');
	});

	it('ties itself to the named form, and disables itself', () => {
		const constraint = constraintOnServer({ form: 'order', disabled: true });

		expect(constraint.attributes.form).toBe('order');
		expect(constraint.attributes.disabled).toBeDefined();
	});
});
