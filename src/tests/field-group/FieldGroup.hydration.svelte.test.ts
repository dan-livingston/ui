import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import FieldGroupFixture from '../fixtures/FieldGroupFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof FieldGroupFixture>;

const fixturePath = new URL('../fixtures/FieldGroupFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(FieldGroupFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	stacked: {},
	'with a legend': { legend: 'Contact' },
	'in columns': { layout: 'columns' },
	'with actions': { withActions: true },
	'with other attributes': { 'aria-describedby': 'hint', id: 'contact' },
	'as two instances': { copies: 2, legend: 'Contact' }
};

describe('FieldGroup hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('textbox', { name: 'Name' }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('becomes a named group when a legend arrives after hydrating', async () => {
		const props = $state<FixtureProps>({});
		await hydrateFixture(props);

		props.legend = 'Contact';

		await expect.element(page.getByRole('group', { name: 'Contact' })).toBeInTheDocument();
		await expect.element(page.getByRole('textbox', { name: 'Email' })).toBeInTheDocument();
	});
});
