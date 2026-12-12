import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import SeparatorFixture from '../fixtures/SeparatorFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof SeparatorFixture>;

const fixturePath = new URL('../fixtures/SeparatorFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(SeparatorFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	horizontal: {},
	vertical: { orientation: 'vertical' },
	'with other attributes': { 'aria-label': 'Actions', id: 'divider' },
	'as two instances': { copies: 2 }
};

describe('Separator hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('separator').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('adopts the server-rendered DOM decorative without a mismatch', async () => {
		const hydrated = await hydrateFixture({ decorative: true });

		expect(page.getByRole('separator').all()).toHaveLength(0);
		expectAdopted(hydrated);
	});

	it('follows a new orientation after hydrating', async () => {
		const props = $state<FixtureProps>({});
		await hydrateFixture(props);
		const separator = page.getByRole('separator');

		props.orientation = 'vertical';

		await expect.element(separator).toHaveAttribute('aria-orientation', 'vertical');
	});
});
