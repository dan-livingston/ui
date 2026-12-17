import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { addToBody } from '../fixtures/add-to-body.js';
import ScrollRegionFixture from '../fixtures/ScrollRegionFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ScrollRegionFixture>;

const fixturePath = new URL('../fixtures/ScrollRegionFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(ScrollRegionFixture, fixturePath, props);

// Content narrow enough to fit, so the scroller keeps the served HTML.
const states: Record<string, FixtureProps> = {
	named: { 'aria-label': 'Planets', contentInlineSize: '10rem' },
	'named by aria-labelledby': { 'aria-labelledby': 'heading', contentInlineSize: '10rem' },
	unnamed: { contentInlineSize: '10rem' },
	'holding a control': { 'aria-label': 'Planets', contentInlineSize: '10rem', withButton: true },
	'with other attributes': {
		'aria-label': 'Planets',
		contentInlineSize: '10rem',
		class: 'framed',
		style: 'max-block-size: 10rem',
		'data-test': 'planets',
		title: 'Planets'
	},
	'as two instances': { 'aria-label': 'Planets', contentInlineSize: '10rem', copies: 2 }
};

describe('ScrollRegion hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByText('Planets by distance from the Sun').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('becomes a tab stop and a named region after hydrating, while its content overflows', async () => {
		addToBody('<h2 id="heading">Inner planets</h2>');
		const hydrated = await hydrateFixture({
			'aria-label': 'Planets',
			'aria-labelledby': 'heading'
		});
		const scroller = page.getByText('Planets by distance from the Sun').element().parentElement!;

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		expect(page.getByRole('region', { name: 'Inner planets' }).element()).toBe(scroller);
		// The attachment adds these once it sees the content overflow, which this test asserts.
		expectAdopted(hydrated, { except: ['tabindex', 'role', 'aria-label', 'aria-labelledby'] });
	});
});
