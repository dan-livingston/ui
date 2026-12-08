import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import TooltipFixture from '../fixtures/TooltipFixture.svelte';
import { addToBody } from '../fixtures/add-to-body.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof TooltipFixture>;

const fixturePath = new URL('../fixtures/TooltipFixture.svelte', import.meta.url).pathname;

const baseProps = { text: 'Copy to clipboard' };

const hydrateFixture = (props: Partial<FixtureProps> = {}) =>
	hydrateFromServer(TooltipFixture, fixturePath, { ...baseProps, ...props });

const states: Record<string, Partial<FixtureProps>> = {
	'by default': {},
	'without text': { text: '' },
	'on a library Button': { withButton: true },
	'with the trigger’s own description and style': {
		triggerDescribedBy: 'copy-hint',
		triggerStyle: 'margin: 0'
	},
	'with a consumer id': { id: 'copy-tip' },
	'with other attributes': { 'data-test': 'tip', lang: 'en' },
	'as two instances': { copies: 2 }
};

describe('Tooltip hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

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

	it('shows on hover after hydrating', async () => {
		// The pointer may rest where the button renders, and a hover that doesn't move fires no pointerenter.
		await userEvent.hover(page.elementLocator(addToBody('<p>Elsewhere</p>')));
		await hydrateFixture({ delay: 0 });

		await userEvent.hover(page.getByRole('button', { name: 'Copy' }));

		await expect.element(page.getByRole('tooltip')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Copy' }))
			.toHaveAccessibleDescription('Copy to clipboard');
	});
});
