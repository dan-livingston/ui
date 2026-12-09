import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import DisclosureFixture from '../fixtures/DisclosureFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof DisclosureFixture>;

const fixturePath = new URL('../fixtures/DisclosureFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(DisclosureFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'when collapsed': {},
	'when open': { open: true },
	'with other attributes': { id: 'shipping', 'data-test': 'shipping' },
	'as two instances': { copies: 2 }
};

describe('Disclosure hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('button').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('toggles after hydrating', async () => {
		await hydrateFixture();
		const button = page.getByRole('button', { name: 'Shipping' });

		await userEvent.click(button);

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByText('Ships within two days.')).toBeVisible();
	});
});
