import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ButtonFixture from '../fixtures/ButtonFixture.svelte';
import { serverElements } from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof ButtonFixture>>;

function renderButtons(props: FixtureProps = {}) {
	const { body } = render(ButtonFixture, { props });
	return serverElements(body).filter((element) => element.name === 'button');
}

function renderButton(props: FixtureProps = {}) {
	const buttons = renderButtons(props);
	expect(buttons).toHaveLength(1);
	return buttons[0];
}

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

	it('renders disabled', () => {
		expect(renderButton({ disabled: true }).attributes.disabled).toBeDefined();
	});

	it('gives two instances no ids that could collide', () => {
		const buttons = renderButtons({ copies: 2 });

		expect(buttons).toHaveLength(2);
		expect(buttons.filter((button) => 'id' in button.attributes)).toEqual([]);
	});

	it('puts other attributes on the button', () => {
		const button = renderButton({ 'aria-label': 'Save draft', 'data-test': 'save' });

		expect(button.attributes).toMatchObject({ 'aria-label': 'Save draft', 'data-test': 'save' });
	});
});
