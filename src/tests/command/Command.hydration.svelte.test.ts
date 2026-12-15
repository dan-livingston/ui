import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import CommandFixture from '../fixtures/CommandFixture.svelte';
import { commands } from '../fixtures/commands.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof CommandFixture>;

const fixturePath = new URL('../fixtures/CommandFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Command', items: commands };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(CommandFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with every item': {},
	'with a query': { query: 'zoom' },
	'with a custom filter': { withFilter: true, query: 'C' },
	'with an item snippet': { withItem: true },
	'with an empty snippet and no match': { withEmpty: true, query: 'xyz' },
	'with an empty snippet and matches': { withEmpty: true },
	'with a consumer id': { id: 'palette' },
	'with other attributes': { spellcheck: false, 'data-test': 'palette' },
	'as two instances': { copies: 2 }
};

describe('Command hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('combobox').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('keeps the listbox connected to the input', async () => {
		await hydrateFixture();

		const input = page.getByRole('combobox', { name: 'Command' });
		const listbox = page.getByRole('listbox', { name: 'Command' });
		await expect.element(input).toHaveAttribute('aria-controls', listbox.element().id);
	});

	it('filters and moves through the items after hydrating', async () => {
		await hydrateFixture();
		const input = page.getByRole('combobox', { name: 'Command' });

		await input.fill('zoom');
		await userEvent.keyboard('{ArrowDown}');

		const zoomOut = page.getByRole('option', { name: 'Zoom out' });
		await expect.element(zoomOut).toHaveAttribute('aria-selected', 'true');
		await expect.element(input).toHaveAttribute('aria-activedescendant', zoomOut.element().id);
		expect(page.getByRole('option').all()).toHaveLength(2);
	});
});
