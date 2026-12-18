import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ButtonFixture from '../fixtures/ButtonFixture.svelte';
import { hasAttribute, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof ButtonFixture>>;

function renderButtons(props: FixtureProps = {}) {
	const { body } = render(ButtonFixture, { props });
	return serverElements(body).filter((element) => element.name === 'button');
}

const renderButton = (props: FixtureProps = {}) => one(renderButtons(props), () => true);

describe('Button on the server', () => {
	it('renders a native button that does not submit, named by its content', () => {
		const button = renderButton({ text: 'Save' });

		expect(button.attributes.type).toBe('button');
		expect(button.text).toBe('Save');
		expect(button.attributes).not.toHaveProperty('aria-pressed');
		expect(button.attributes).not.toHaveProperty('disabled');
	});

	it('renders the given type', () => {
		expect(renderButton({ type: 'submit' }).attributes.type).toBe('submit');
	});

	it.each([
		[false, 'false'],
		[true, 'true']
	])('renders a toggle button pressed %s with aria-pressed', (pressed, value) => {
		expect(renderButton({ pressed }).attributes['aria-pressed']).toBe(value);
	});

	it.each(['default', 'primary', 'danger'] as const)('renders the %s variant', (variant) => {
		expect(renderButton({ variant }).attributes['data-variant']).toBe(variant);
	});

	it('renders the default variant when none is given', () => {
		expect(renderButton().attributes['data-variant']).toBe('default');
	});

	it('renders disabled', () => {
		expect(renderButton({ disabled: true }).attributes.disabled).toBeDefined();
	});

	it('gives two instances no ids that could collide', () => {
		const buttons = renderButtons({ copies: 2 });

		expect(buttons).toHaveLength(2);
		expect(buttons.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the button', () => {
		const button = renderButton({ 'aria-label': 'Save draft', 'data-test': 'save' });

		expect(button.attributes).toMatchObject({ 'aria-label': 'Save draft', 'data-test': 'save' });
	});
});
