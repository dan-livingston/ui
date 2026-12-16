import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import NavigationMenuFixture from '../fixtures/NavigationMenuFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof NavigationMenuFixture>;

const fixturePath = new URL('../fixtures/NavigationMenuFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(NavigationMenuFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with the default items': {},
	'with a current page': { current: '/about/team' },
	'with the item snippet': { boldItems: true },
	'with other attributes': { 'aria-labelledby': 'site', 'data-test': 'site-nav' },
	'as two instances': { copies: 2 }
};

describe('NavigationMenu hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('navigation').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('opens a section and moves through it after hydrating', async () => {
		await hydrateFixture();
		const button = page.getByRole('button', { name: 'About' });

		await userEvent.click(button);
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await userEvent.keyboard('{ArrowDown}');

		await expect.element(page.getByRole('link', { name: 'Overview' })).toHaveFocus();
	});
});
