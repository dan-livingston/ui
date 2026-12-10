import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import MeterFixture from '../fixtures/MeterFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof MeterFixture>;

const fixturePath = new URL('../fixtures/MeterFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) => hydrateFromServer(MeterFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with a value only': { 'aria-label': 'Battery' },
	'with a custom range and a clamped value': { value: 50, min: 10, max: 30, 'aria-label': 'Load' },
	'with bounds that are not numbers': { min: NaN, max: NaN, 'aria-label': 'Load' },
	'with a max below min': { value: 5, min: 10, max: 0, 'aria-label': 'Load' },
	'with a label': { label: 'Storage' },
	'with value text only': { valueText: '40 GB of 100 GB', 'aria-label': 'Storage' },
	'with a label and value text': { label: 'Storage', valueText: '40 GB of 100 GB' },
	'with a consumer aria-labelledby': { label: 'Storage', 'aria-labelledby': 'device' },
	'with a consumer id': { label: 'Storage', id: 'disk' },
	'with other attributes': { 'aria-label': 'Battery', 'data-test': 'battery' },
	'as two instances': { label: 'Storage', copies: 2 }
};

describe('Meter hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('meter').all()).toHaveLength((props.copies as number | undefined) ?? 1);
			expectAdopted(hydrated);
		}
	);

	it('follows a new value after hydrating', async () => {
		const props = $state<FixtureProps>({ label: 'Storage' });
		await hydrateFixture(props);
		const meter = page.getByRole('meter', { name: 'Storage' });

		props.value = 70;

		await expect.element(meter).toHaveAttribute('aria-valuenow', '70');
	});
});
