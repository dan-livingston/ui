import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import NavListFixture from '../fixtures/NavListFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof NavListFixture>;

const fixturePath = new URL('../fixtures/NavListFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(NavListFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with no current page': {},
	'with a current page': { current: '/folders/travel' },
	'with the trailing snippet': { counts: true },
	'with other attributes': { 'aria-label': 'Mail', 'data-test': 'folders' },
	'as two instances': { copies: 2 }
};

describe('NavList hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('list', { name: 'Folders' }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('follows a new current page after hydrating', async () => {
		const props = $state<FixtureProps>({ current: '/inbox' });
		await hydrateFixture(props);

		props.current = '/folders/receipts';

		await expect
			.element(page.getByRole('link', { name: 'Receipts' }))
			.toHaveAttribute('aria-current', 'page');
		await expect
			.element(page.getByRole('link', { name: 'Inbox' }))
			.not.toHaveAttribute('aria-current');
	});
});
