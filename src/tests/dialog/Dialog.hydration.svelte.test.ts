import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import DialogFixture from '../fixtures/DialogFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof DialogFixture>;

const fixturePath = new URL('../fixtures/DialogFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(DialogFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'when closed': {},
	'with a description and a close button': {
		description: 'This cannot be undone.',
		closeLabel: 'Close'
	},
	'with other attributes': { id: 'confirm', 'data-test': 'confirm' },
	'as two instances': { copies: 2, description: 'This cannot be undone.' }
};

describe('Dialog hydration', () => {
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

	it('adopts the server-rendered DOM of an open dialog and opens it as a modal', async () => {
		const hydrated = await hydrateFixture({ open: true });

		const dialog = page.getByRole('dialog', { name: 'Delete file' });
		await expect.element(dialog).toBeVisible();
		expect(dialog.element().matches(':modal')).toBe(true);
		// Opening adds the `open` attribute, which the server's HTML can't have, since a modal opens
		// only from script. Closing removes it again, leaving what hydration itself changed.
		(dialog.element() as HTMLDialogElement).close();
		expectAdopted(hydrated);
	});

	it('closes on Escape after hydrating', async () => {
		await hydrateFixture({ open: true });
		const dialog = page.getByRole('dialog', { name: 'Delete file' });
		await expect.element(dialog).toBeVisible();

		await userEvent.keyboard('{Escape}');

		await expect.element(dialog).not.toBeInTheDocument();
	});
});
