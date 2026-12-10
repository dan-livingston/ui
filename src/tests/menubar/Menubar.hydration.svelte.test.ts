import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import MenubarFixture from '../fixtures/MenubarFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof MenubarFixture>;

const fixturePath = new URL('../fixtures/MenubarFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Editor' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(MenubarFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with nothing checked': {},
	'with checked items': { checked: ['ruler', 'large'] },
	'named by a visible label': { label: undefined, 'aria-labelledby': 'editor-heading' },
	'with an item snippet': { boldItems: true },
	'with other attributes': { id: 'editor-menubar', 'data-test': 'editor' },
	'as two instances': { copies: 2 }
};

describe('Menubar hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('menubar').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('opens a menu and checks an item after hydrating', async () => {
		await hydrateFixture({ checked: ['ruler'] });

		await userEvent.click(page.getByRole('menuitem', { name: 'View' }));
		const ruler = page.getByRole('menuitemcheckbox', { name: 'Ruler' });
		await expect.element(ruler).toHaveAttribute('aria-checked', 'true');
		await userEvent.click(ruler);

		await expect
			.element(page.getByRole('menuitem', { name: 'View' }))
			.toHaveAttribute('aria-expanded', 'false');
		await userEvent.click(page.getByRole('menuitem', { name: 'View' }));
		await expect.element(ruler).toHaveAttribute('aria-checked', 'false');
	});
});
