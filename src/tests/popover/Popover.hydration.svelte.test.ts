import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import PopoverFixture from '../fixtures/PopoverFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof PopoverFixture>;

const fixturePath = new URL('../fixtures/PopoverFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(PopoverFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'when closed': {},
	'with a heading and a close button': { withHeading: true, closeLabel: 'Close' },
	'while disabled': { disabled: true },
	'with other attributes': { id: 'share', 'data-test': 'share' },
	'as two instances': { copies: 2, withHeading: true }
};

describe('Popover hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('dialog', { includeHidden: true }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('adopts the server-rendered DOM of an open popover and shows it', async () => {
		const hydrated = await hydrateFixture({ open: true });

		await expect.element(page.getByRole('dialog', { name: 'Share' })).toBeVisible();
		expectAdopted(hydrated);
	});

	it('opens on a click and closes on Escape after hydrating', async () => {
		await hydrateFixture();
		const button = page.getByRole('button', { name: 'Share' });

		await button.click();
		await expect.element(page.getByRole('textbox', { name: 'Email' })).toHaveFocus();
		await userEvent.keyboard('{Escape}');

		await expect.element(page.getByRole('dialog', { includeHidden: true })).not.toBeVisible();
		await expect.element(button).toHaveFocus();
	});
});
