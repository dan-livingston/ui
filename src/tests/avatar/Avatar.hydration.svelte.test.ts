import type { ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import AvatarFixture from '../fixtures/AvatarFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { brokenPicture, picture } from '../fixtures/images.js';
import { wait } from '../fixtures/wait.js';

type FixtureProps = ComponentProps<typeof AvatarFixture>;

const fixturePath = new URL('../fixtures/AvatarFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(AvatarFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with initials': {},
	'with a picture': { src: picture() },
	'with an empty source': { src: '' },
	'with initials the consumer sets': { initials: 'Dr' },
	'with other attributes': { id: 'ada', title: 'Ada Lovelace' },
	'as two instances': { copies: 2 }
};

describe('Avatar hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('img', { name: 'Ada Lovelace' }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			// Svelte drops the `onload` and `onerror` the server writes to catch an event before
			// hydrating; the tests below cover both.
			expectAdopted(hydrated, { except: ['onload', 'onerror'] });
		}
	);

	it('drops the server’s event catchers from the picture once hydrated', async () => {
		await hydrateFixture({ src: picture() });
		const image = page.getByRole('img', { name: 'Ada Lovelace' }).element().querySelector('img');

		expect(image).not.toHaveAttribute('onload');
		expect(image).not.toHaveAttribute('onerror');
	});

	it('adopts the server-rendered DOM decorative without a mismatch', async () => {
		const hydrated = await hydrateFixture({ decorative: true });

		expect(page.getByRole('img').all()).toHaveLength(0);
		expectAdopted(hydrated);
	});

	it('adopts the server-rendered DOM with an empty name without a mismatch', async () => {
		const hydrated = await hydrateFixture({ name: '' });

		expect(page.getByRole('img').all()).toHaveLength(0);
		expectAdopted(hydrated);
	});

	it('adopts the server-rendered DOM named by aria-labelledby without a mismatch', async () => {
		addToBody('<p id="author">Written by Ada Lovelace</p>');
		const hydrated = await hydrateFixture({ name: '', 'aria-labelledby': 'author' });

		await expect
			.element(page.getByRole('img', { name: 'Written by Ada Lovelace' }))
			.toBeInTheDocument();
		expectAdopted(hydrated);
	});

	/** Hydrates the server's HTML for `props` once its picture has fired `event`. */
	async function hydrateAfter(event: 'load' | 'error', props: FixtureProps) {
		const hydrated = await hydrateFromServer(AvatarFixture, fixturePath, props, async (form) => {
			await new Promise((resolve) => form.querySelector('img')!.addEventListener(event, resolve));
			// A promise resolved in a listener resumes while the event is still dispatching, which
			// Svelte can't replay; a page hydrates in a later task.
			await wait();
		});
		onTestFinished(() => {
			expect(hydrated.warn).not.toHaveBeenCalled();
			expect(hydrated.error).not.toHaveBeenCalled();
		});
		return page.getByRole('img', { name: 'Ada Lovelace' });
	}

	it('drops a picture that failed to load before hydrating', async () => {
		const avatar = await hydrateAfter('error', { src: brokenPicture });

		await expect.poll(() => avatar.element().querySelector('img')).toBeNull();
		await expect.element(page.getByText('AL', { exact: true })).toBeVisible();
	});

	it('drops the initials under a picture that loaded before hydrating', async () => {
		const avatar = await hydrateAfter('load', { src: picture() });

		await expect.element(page.getByText('AL', { exact: true })).not.toBeInTheDocument();
		expect(avatar.element().querySelector('img')).toHaveAttribute('src', picture());
	});

	it('follows a new name after hydrating', async () => {
		const props = $state<FixtureProps>({});
		await hydrateFixture(props);

		props.name = 'Grace Hopper';

		await expect.element(page.getByRole('img', { name: 'Grace Hopper' })).toBeVisible();
	});
});
