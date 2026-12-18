import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ButtonFixture from '../fixtures/ButtonFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ButtonFixture>;

const fixturePath = new URL('../fixtures/ButtonFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(ButtonFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'as a plain button': {},
	'with a type': { type: 'submit' },
	'when not pressed': { pressed: false },
	'when pressed': { pressed: true },
	'when disabled': { disabled: true },
	'as primary': { variant: 'primary' },
	'as danger': { variant: 'danger' },
	'with other attributes': { 'aria-label': 'Save draft', 'data-test': 'save' },
	'as two instances': { copies: 2 }
};

describe('Button hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('button').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('toggles after hydrating', async () => {
		await hydrateFixture({ pressed: false });
		const button = page.getByRole('button', { name: 'Save' });

		await userEvent.click(button);

		await expect.element(button).toHaveAttribute('aria-pressed', 'true');
	});
});
