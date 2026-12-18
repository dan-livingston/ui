import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import KbdFixture from '../fixtures/KbdFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof KbdFixture>;

const fixturePath = new URL('../fixtures/KbdFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) => hydrateFromServer(KbdFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with plain keys': { keys: ['Ctrl', 'K'] },
	'with a spoken name': { keys: [{ label: '⌘', name: 'Command' }, 'K'] },
	'with other attributes': { keys: ['Ctrl', 'K'], 'aria-hidden': 'true', id: 'shortcut' },
	'as two instances': { keys: ['Ctrl', 'K'], copies: 2 }
};

describe('Kbd hydration', () => {
	warmUpServerRender(fixturePath, { keys: ['Ctrl', 'K'] });

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByText(/^Press/).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('follows new keys after hydrating', async () => {
		const props = $state<FixtureProps>({ keys: ['Ctrl', 'K'] });
		await hydrateFixture(props);

		props.keys = [{ label: '⌘', name: 'Command' }, 'K'];

		await expect.element(page.getByText(/^Press/)).toHaveTextContent('Press ⌘Command K to search.');
	});
});
