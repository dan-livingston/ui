import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import WizardFixture from '../fixtures/WizardFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof WizardFixture>;

const fixturePath = new URL('../fixtures/WizardFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(WizardFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'on the first step': {},
	'on a later step': { value: 'review', completedLabel: 'completed' },
	'with another heading level': { headingLevel: 3 },
	'with other attributes': { 'data-test': 'sign-up' },
	'as two instances': { copies: 2 }
};

describe('Wizard hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('list').all()).toHaveLength((props.copies as number | undefined) ?? 1);
			expectAdopted(hydrated);
		}
	);

	it('moves between steps once hydrated', async () => {
		await hydrateFixture({});

		await userEvent.fill(page.getByRole('textbox', { name: 'Email' }), 'ada@example.com');
		await page.getByRole('button', { name: 'Next' }).click();

		await expect.element(page.getByRole('heading', { name: 'Plan step 2 of 3' })).toHaveFocus();
	});
});
