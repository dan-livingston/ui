import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import WizardFixture from '../fixtures/WizardFixture.svelte';
import {
	has,
	hasAttribute,
	hasClass,
	isTag,
	one,
	elementIds,
	serverElements,
	shownPanels,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof WizardFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(WizardFixture, { props }).body);

const fieldsets = (elements: ServerElement[]) => elements.filter(isTag('fieldset'));
/** The text of the wizard's own buttons, leaving out the Plan step's Select. */
const buttonTexts = (elements: ServerElement[]) =>
	texts(elements.filter((element) => isTag('button')(element) && !hasAttribute('role')(element)));

describe('Wizard on the server', () => {
	it('renders the first step current, with every step’s fields in the page', () => {
		const elements = renderElements();

		expect(texts(elements.filter(hasClass('step')))).toEqual(['1 Account', '2 Plan', '3 Review']);
		expect(one(elements, has('aria-current', 'step')).text).toContain('Account');
		expect(shownPanels(fieldsets(elements))).toEqual([expect.stringContaining('Email')]);
		expect(fieldsets(elements)).toHaveLength(3);
		expect(elements.filter(has('name', 'email'))).toHaveLength(1);
		expect(elements.filter(isTag('h2'))).toHaveLength(3);
		expect(buttonTexts(elements)).toEqual(['Next']);
		expect(
			one(elements, (element) => isTag('button')(element) && element.text.trim() === 'Next')
				.attributes.type
		).toBe('submit');
	});

	it('renders the step the value names, with the earlier steps as buttons', () => {
		const elements = renderElements({ value: 'review', completedLabel: 'completed' });

		expect(one(elements, has('aria-current', 'step')).text).toContain('Review');
		expect(shownPanels(fieldsets(elements))).toEqual([expect.stringContaining('Review panel')]);
		expect(buttonTexts(elements)).toEqual([
			'Account completed',
			'Plan completed',
			'Back',
			'Create account'
		]);
		expect(
			elements.filter(hasClass('step-button')).map((button) => button.attributes.type)
		).toEqual(['button', 'button']);
	});

	it('renders headings at the level given', () => {
		const elements = renderElements({ headingLevel: 3 });

		expect(
			elements.filter(isTag('h3')).map(({ text }) => text.replace(/\s+/g, ' ').trim())
		).toEqual(['Account step 1 of 3', 'Plan step 2 of 3', 'Review step 3 of 3']);
	});

	it('gives two instances distinct ids', () => {
		const elements = renderElements({ copies: 2 });
		const ids = elementIds(elements);

		expect(ids.length).toBeGreaterThan(0);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the root', () => {
		const root = one(renderElements({ 'data-test': 'sign-up' }), hasClass('wizard'));

		expect(root.attributes['data-test']).toBe('sign-up');
	});
});
