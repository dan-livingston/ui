import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import WindowSplitterFixture from '../fixtures/WindowSplitterFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof WindowSplitterFixture>;

const fixturePath = new URL('../fixtures/WindowSplitterFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(WindowSplitterFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with no value': {},
	'with a value in a custom range': { value: 5, min: 20, max: 70 },
	horizontal: { value: 30, orientation: 'horizontal' },
	'with the primary pane collapsed': { value: 0 },
	'with the secondary pane collapsed': { value: 100 },
	'with a consumer style': { style: 'block-size: 10rem' },
	'as two instances': { copies: 2 }
};

describe('WindowSplitter hydration', () => {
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

	it('moves with the keyboard after hydrating', async () => {
		await hydrateFixture({ value: 30 });
		const splitter = page.getByRole('separator', { name: 'Folders' });

		await focusByTab(splitter);
		await userEvent.keyboard('{ArrowRight}');

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '35');
	});
});
