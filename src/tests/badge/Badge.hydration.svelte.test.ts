import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import BadgeFixture from '../fixtures/BadgeFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof BadgeFixture>;

const fixturePath = new URL('../fixtures/BadgeFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) => hydrateFromServer(BadgeFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	neutral: {},
	accent: { variant: 'accent' },
	success: { variant: 'success' },
	warning: { variant: 'warning' },
	danger: { variant: 'danger' },
	'with other attributes': { id: 'status', title: 'Workflow status' },
	'as two instances': { copies: 2 }
};

describe('Badge hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByText('In progress').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('follows a new label and variant after hydrating', async () => {
		const props = $state<FixtureProps>({});
		await hydrateFixture(props);
		const badge = page.getByText('In progress').element();

		props.label = 'Done';
		props.variant = 'success';

		await expect.element(page.getByText('Done')).toHaveAttribute('data-variant', 'success');
		expect(page.getByText('Done').element()).toBe(badge);
	});
});
