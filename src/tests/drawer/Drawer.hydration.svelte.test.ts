import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import DrawerFixture from '../fixtures/DrawerFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof DrawerFixture>;

const fixturePath = new URL('../fixtures/DrawerFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(DrawerFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'when closed': {},
	'with a description and a close button': {
		description: 'Applies to every folder.',
		closeLabel: 'Close'
	},
	'on the start side': { side: 'start' },
	'on the top side': { side: 'top' },
	'on the bottom side': { side: 'bottom' },
	'with other attributes': { id: 'filters', 'data-test': 'filters' },
	'with a consumer aria-describedby': {
		description: 'Applies to every folder.',
		'aria-describedby': 'note'
	},
	'as two instances': { copies: 2, description: 'Applies to every folder.' }
};

describe('Drawer hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('dialog', { includeHidden: true }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('adopts the server-rendered DOM of an open drawer and opens it as a modal', async () => {
		const hydrated = await hydrateFixture({ open: true });

		const drawer = page.getByRole('dialog', { name: 'Filters' });
		await expect.element(drawer).toBeVisible();
		expect(drawer.element().matches(':modal')).toBe(true);
		// Opening adds the `open` attribute, which the server's HTML can't have, since a modal opens
		// only from script. Closing removes it again, leaving what hydration itself changed.
		(drawer.element() as HTMLDialogElement).close();
		expectAdopted(hydrated);
	});

	it('closes on Escape after hydrating', async () => {
		await hydrateFixture({ open: true });
		const drawer = page.getByRole('dialog', { name: 'Filters' });
		await expect.element(drawer).toBeVisible();

		await userEvent.keyboard('{Escape}');

		await expect.element(drawer).not.toBeInTheDocument();
	});
});
