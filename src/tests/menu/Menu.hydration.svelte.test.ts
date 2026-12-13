import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import MenuFixture from '../fixtures/MenuFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof MenuFixture>;

const fixturePath = new URL('../fixtures/MenuFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(MenuFixture, fixturePath, overrides);

const states: Record<string, Partial<FixtureProps>> = {
	'with nothing checked': {},
	'with checked items': { checked: ['pinned', 'blue'] },
	'with an item snippet': { boldItems: true },
	'with other IDs': { id: 'photos' }
};

describe('Menu hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('menu', { includeHidden: true }).all()).toHaveLength(3);
			expectAdopted(hydrated);
		}
	);

	it('opens and moves focus with the pointer and keys after hydrating', async () => {
		await hydrateFixture({ open: true });

		const menu = page.getByRole('menu', { name: 'File actions' });
		await expect.element(menu).toBeVisible();
		await userEvent.hover(page.getByRole('menuitem', { name: 'Rename' }));
		await expect.element(page.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(page.getByRole('menuitemcheckbox', { name: 'Pinned' })).toHaveFocus();
	});
});
