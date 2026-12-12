import { flushSync, hydrate, unmount, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import SidebarFixture from '../fixtures/SidebarFixture.svelte';
import { formOnPage } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof SidebarFixture>;

const fixturePath = new URL('../fixtures/SidebarFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps = {}) =>
	hydrateFromServer(SidebarFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'when closed': {},
	'as a complementary landmark': { landmark: 'complementary' },
	'with a close button': { closeLabel: 'Close' },
	'with other attributes': { id: 'mail-folders', 'aria-label': 'Folders', 'data-test': 'folders' },
	'as two instances': { copies: 2 }
};

describe('Sidebar hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('button', { name: 'Menu' }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('adopts the server-rendered DOM of an open drawer and opens it', async () => {
		const hydrated = await hydrateFixture({ open: true });

		await expect.element(page.getByRole('navigation')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Menu' }))
			.toHaveAttribute('aria-expanded', 'true');
		expectAdopted(hydrated);
	});

	it('opens from its toggle before hydrating, and follows that once hydrated', async () => {
		const onopenchange = vi.fn();
		const { form } = formOnPage();
		form.innerHTML = await commands.renderOnServer(fixturePath, {});
		const toggle = page.getByRole('button', { name: 'Menu' });

		await userEvent.click(toggle);
		await expect.element(page.getByRole('navigation')).toBeVisible();
		const app = hydrate(SidebarFixture, { target: form, props: { onopenchange } });
		onTestFinished(() => void unmount(app));
		flushSync();

		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(true);
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
	});

	it('toggles after hydrating', async () => {
		await hydrateFixture();
		const toggle = page.getByRole('button', { name: 'Menu' });

		await userEvent.click(toggle);

		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByRole('link', { name: 'Inbox' })).toBeVisible();
	});
});
