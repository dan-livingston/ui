import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import FeedFixture from '../fixtures/FeedFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { posts } from '../fixtures/posts.js';

type FixtureProps = ComponentProps<typeof FeedFixture>;

const fixturePath = new URL('../fixtures/FeedFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'News', items: posts(3) };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(FeedFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with an unknown total': {},
	'with a known total': { total: 12 },
	'while busy': { busy: true },
	'named by a visible label': { label: undefined, 'aria-labelledby': 'news-heading' },
	'with other attributes': { id: 'news', 'data-test': 'news' },
	'as two instances': { copies: 2 }
};

const article = (name: string) => page.getByRole('article', { name, exact: true });

describe('Feed hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('feed').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('moves between articles with Page Down after hydrating', async () => {
		await hydrateFixture();

		await focusByTab(article('Post 1'));
		await userEvent.keyboard('{PageDown}');
		await expect.element(article('Post 2')).toHaveAccessibleDescription('Body of post 2.');
		await expect.element(article('Post 2')).toHaveFocus();
	});
});
