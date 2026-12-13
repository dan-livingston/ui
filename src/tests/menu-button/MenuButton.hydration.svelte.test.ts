import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import MenuButtonFixture from '../fixtures/MenuButtonFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof MenuButtonFixture>;

const fixturePath = new URL('../fixtures/MenuButtonFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(MenuButtonFixture, fixturePath, overrides);

const states: Record<string, Partial<FixtureProps>> = {
	'with nothing checked': {},
	'with checked items': { checked: ['pinned', 'blue'] },
	disabled: { disabled: true },
	'with an item snippet': { boldItems: true },
	'with an icon in place of its label': { iconOnly: true, 'aria-label': 'More actions' },
	'with a consumer id': { id: 'actions' },
	'with other attributes': { title: 'File actions', class: 'wide', style: 'inline-size: 20rem' },
	'as two instances': { copies: 2 }
};

describe('MenuButton hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('menu', { includeHidden: true }).all()).toHaveLength(
				3 * ((overrides.copies as number | undefined) ?? 1)
			);
			expectAdopted(hydrated);
		}
	);

	it('opens its menu and checks an item after hydrating', async () => {
		await hydrateFixture({ checked: ['pinned'] });

		await page.getByRole('button', { name: 'Actions' }).click();
		const pinned = page.getByRole('menuitemcheckbox', { name: 'Pinned' });
		await expect.element(pinned).toHaveAttribute('aria-checked', 'true');
		await userEvent.click(pinned);

		await expect
			.element(page.getByRole('menu', { name: 'Actions', includeHidden: true }))
			.not.toBeVisible();
		await page.getByRole('button', { name: 'Actions' }).click();
		await expect.element(pinned).toHaveAttribute('aria-checked', 'false');
	});
});
