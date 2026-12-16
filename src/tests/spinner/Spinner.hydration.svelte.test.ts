import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import SpinnerFixture from '../fixtures/SpinnerFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof SpinnerFixture>;

const fixturePath = new URL('../fixtures/SpinnerFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(SpinnerFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'without a label': { 'aria-label': 'Loading' },
	'with a label': { label: 'Loading' },
	'with a consumer aria-labelledby': { label: 'Loading', 'aria-labelledby': 'inbox' },
	'with a consumer id': { label: 'Saving', id: 'saving' },
	'with other attributes': { 'aria-label': 'Loading', 'data-test': 'inbox' },
	'as two instances': { label: 'Loading', copies: 2 }
};

describe('Spinner hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('progressbar').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('follows a label that arrives after hydrating', async () => {
		const props = $state<FixtureProps>({ 'aria-label': 'Loading' });
		await hydrateFixture(props);

		props.label = 'Fetching messages';

		await expect.element(page.getByRole('progressbar')).toHaveAccessibleName('Fetching messages');
	});
});
