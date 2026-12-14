import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import HiddenConstraintFixture from '../fixtures/HiddenConstraintFixture.svelte';
import { requiredMessage } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof HiddenConstraintFixture>;

const fixturePath = new URL('../fixtures/HiddenConstraintFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(HiddenConstraintFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	empty: {},
	'with a value': { value: 'apple' },
	'tied to a named form': { form: 'order' },
	disabled: { disabled: true }
};

describe('HiddenConstraint hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			expectAdopted(await hydrateFixture(props));
		}
	);

	it('reports the browser’s message and hands focus on when a check finds it empty', async () => {
		const { form } = await hydrateFixture();

		expect(form.checkValidity()).toBe(false);

		await expect.element(page.getByText(requiredMessage())).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Fruit' })).toHaveFocus();
	});
});
