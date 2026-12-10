import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ToolbarFixture from '../fixtures/ToolbarFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ToolbarFixture>;

const fixturePath = new URL('../fixtures/ToolbarFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Formatting' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(ToolbarFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'when horizontal': {},
	'when vertical': { orientation: 'vertical' },
	'named by a visible label': { label: undefined, 'aria-labelledby': 'format-heading' },
	'with other attributes': { id: 'format-toolbar', 'data-test': 'format' },
	'as two instances': { copies: 2 }
};

const button = (name: string) => page.getByRole('button', { name });

describe('Toolbar hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('toolbar').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			// Mounting moves every control but the first out of the tab order, by design.
			expectAdopted(hydrated, { except: ['tabindex'] });
		}
	);

	it('takes one tab stop and moves with the arrow keys after hydrating', async () => {
		await hydrateFixture();

		await expect.element(button('Italic')).toHaveAttribute('tabindex', '-1');
		await expect.element(button('Underline')).toHaveAttribute('tabindex', '-1');
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Italic')).toHaveFocus();
	});
});
