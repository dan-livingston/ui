import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ToastFixture from '../fixtures/ToastFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { saved, sent } from '../fixtures/toasts.js';

type FixtureProps = ComponentProps<typeof ToastFixture>;

const fixturePath = new URL('../fixtures/ToastFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: Partial<FixtureProps> = {}) =>
	hydrateFromServer(ToastFixture, fixturePath, { label: 'Notifications', ...props });

// Finite, since props cross to the server as JSON, which has no Infinity.
const states: Record<string, Partial<FixtureProps>> = {
	'with no toasts': {},
	'with toasts': { toasts: [saved, sent], duration: 60_000 },
	'with dismiss buttons': { toasts: [saved], dismissLabel: 'Dismiss', duration: 60_000 },
	'with the toast snippet': { toasts: [saved], withToast: true, duration: 60_000 },
	'with other attributes': { 'aria-describedby': 'help', 'data-test': 'notes' },
	'as two instances': { toasts: [saved], dismissLabel: 'Dismiss', copies: 2, duration: 60_000 }
};

describe('Toast hydration', () => {
	warmUpServerRender(fixturePath, { label: 'Notifications' });

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			const regions = page.getByRole('region', { name: 'Notifications' }).all();
			expect(regions).toHaveLength((props.copies as number | undefined) ?? 1);
			for (const region of regions) expect(region.element().matches(':popover-open')).toBe(true);
			expectAdopted(hydrated);
		}
	);

	it('dismisses a toast from its button after hydrating', async () => {
		await hydrateFixture({ toasts: [saved, sent], dismissLabel: 'Dismiss', duration: 60_000 });
		const items = () => page.getByRole('listitem').all();

		await userEvent.click(page.getByRole('button', { name: 'Dismiss' }).first());

		expect(items()).toHaveLength(1);
		await expect.element(items()[0]).toHaveTextContent('Message sent.');
	});

	it('times out a server-rendered toast after hydrating', async () => {
		await hydrateFixture({ toasts: [saved], duration: 200 });

		await expect.poll(() => page.getByRole('listitem').all()).toHaveLength(0);
	});
});
