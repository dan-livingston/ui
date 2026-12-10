import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import SwitchFixture from '../fixtures/SwitchFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof SwitchFixture>;

const fixturePath = new URL('../fixtures/SwitchFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(SwitchFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	off: {},
	checked: { checked: true },
	'in a form': { checked: true, name: 'wifi', form: 'settings' },
	'with a custom value': { checked: true, name: 'wifi', value: 'yes' },
	'off in a form': { name: 'wifi' },
	disabled: { checked: true, disabled: true, name: 'wifi' },
	required: { required: true },
	'with a description and error': { description: 'Uses more battery.', error: 'Turn it on.' },
	'with a consumer aria-labelledby': { 'aria-labelledby': 'device' },
	'with a consumer aria-describedby': {
		description: 'Uses more battery.',
		error: 'Turn it on.',
		'aria-describedby': 'saver'
	},
	'with a consumer id': { id: 'wifi' },
	'as two instances': { copies: 2 }
};

describe('Switch hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('switch').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('keeps its checked state after hydrating', async () => {
		await hydrateFixture({ checked: true });

		await expect.element(page.getByRole('switch', { name: 'Wi-Fi' })).toBeChecked();
	});

	it('toggles with the keyboard after hydrating', async () => {
		const { form } = await hydrateFixture({ name: 'wifi' });
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' });

		await focusByTab(wifi);
		await userEvent.keyboard(' ');

		await expect.element(wifi).toBeChecked();
		expect([...new FormData(form)]).toEqual([['wifi', 'on']]);
	});
});
