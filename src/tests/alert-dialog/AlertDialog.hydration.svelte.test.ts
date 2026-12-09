import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import AlertDialogFixture from '../fixtures/AlertDialogFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof AlertDialogFixture>;

const fixturePath = new URL('../fixtures/AlertDialogFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(AlertDialogFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'when closed': {},
	'without actions': { actionLabels: [] },
	'with a consumer aria-describedby': { 'aria-describedby': 'note' },
	'with other attributes': { id: 'confirm', 'data-test': 'confirm' },
	'as two instances': { copies: 2 }
};

describe('AlertDialog hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('alertdialog', { includeHidden: true }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('adopts the server-rendered DOM of an open dialog and opens it as a modal', async () => {
		const hydrated = await hydrateFixture({ open: true });

		const dialog = page.getByRole('alertdialog', { name: 'Delete file' });
		await expect.element(dialog).toBeVisible();
		expect(dialog.element().matches(':modal')).toBe(true);
		await expect.element(page.getByRole('button', { name: 'Keep' })).toHaveFocus();
		// Opening adds the `open` attribute, which the server's HTML can't have, since a modal opens
		// only from script. Closing removes it again, leaving what hydration itself changed.
		(dialog.element() as HTMLDialogElement).close();
		expectAdopted(hydrated);
	});

	it('closes from its cancel button after hydrating', async () => {
		await hydrateFixture({ open: true });
		const dialog = page.getByRole('alertdialog', { name: 'Delete file' });
		await expect.element(dialog).toBeVisible();

		await userEvent.click(page.getByRole('button', { name: 'Keep' }));

		await expect.element(dialog).not.toBeInTheDocument();
	});
});
