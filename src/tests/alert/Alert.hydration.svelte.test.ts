import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import AlertFixture from '../fixtures/AlertFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof AlertFixture>;

const fixturePath = new URL('../fixtures/AlertFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) => hydrateFromServer(AlertFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with a message': {},
	'with no message': { message: '' },
	'with other attributes': { 'aria-describedby': 'help', 'data-test': 'expiry' },
	'as two instances': { copies: 2 }
};

describe('Alert hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('alert').all()).toHaveLength((props.copies as number | undefined) ?? 1);
			expectAdopted(hydrated);
		}
	);

	it('shows a new message in the same alert after hydrating', async () => {
		const props = $state<FixtureProps>({ message: '' });
		await hydrateFixture(props);
		const alert = page.getByRole('alert').element();

		props.message = 'Connection lost.';

		await expect.element(page.getByRole('alert')).toHaveTextContent('Connection lost.');
		expect(page.getByRole('alert').element()).toBe(alert);
	});
});
