import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ContextMenuFixture from '../fixtures/ContextMenuFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ContextMenuFixture>;

const fixturePath = new URL('../fixtures/ContextMenuFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'File actions' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(ContextMenuFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with nothing checked': {},
	'with checked items': { checked: ['pinned', 'blue'] },
	'out of the tab order': { tabindex: -1 },
	'with an item snippet': { boldItems: true },
	'with other attributes': { id: 'photo', role: 'region', 'aria-label': 'Photo' },
	'as two instances': { copies: 2 }
};

describe('ContextMenu hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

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

		await userEvent.click(page.getByText('photo.jpg'), { button: 'right' });
		const pinned = page.getByRole('menuitemcheckbox', { name: 'Pinned' });
		await expect.element(pinned).toHaveAttribute('aria-checked', 'true');
		await userEvent.click(pinned);

		await expect
			.element(page.getByRole('menu', { name: 'File actions', includeHidden: true }))
			.not.toBeVisible();
		await userEvent.click(page.getByText('photo.jpg'), { button: 'right' });
		await expect.element(pinned).toHaveAttribute('aria-checked', 'false');
	});
});
