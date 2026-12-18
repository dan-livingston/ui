import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import SearchFieldFixture from '../fixtures/SearchFieldFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries, formOnPage } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof SearchFieldFixture>;

const fixturePath = new URL('../fixtures/SearchFieldFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(SearchFieldFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	empty: {},
	'with its label hidden': { labelHidden: true },
	'with a value': { value: 'tea' },
	'with a clear label, while empty': { clearLabel: 'Clear search' },
	'with a value and a clear label': { value: 'tea', clearLabel: 'Clear search' },
	'named, while empty': { name: 'q' },
	'in a form': { value: 'tea', name: 'q', form: 'shop' },
	disabled: { value: 'tea', disabled: true, name: 'q', clearLabel: 'Clear search' },
	'read-only': { value: 'tea', readonly: true, clearLabel: 'Clear search' },
	required: { required: true },
	'with a description and error': {
		description: 'Searches every shop.',
		error: 'Enter at least two letters.'
	},
	'with a consumer aria-describedby': {
		description: 'Searches every shop.',
		error: 'Enter at least two letters.',
		'aria-describedby': 'tips'
	},
	'with a consumer id': { id: 'site-search' },
	'as two instances': { copies: 2 }
};

describe('SearchField hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('searchbox', { name: 'Search' }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits text typed before the page hydrates', async () => {
		const { form } = formOnPage();
		form.innerHTML = await commands.renderOnServer(fixturePath, { name: 'q' });

		await page.getByRole('searchbox', { name: 'Search' }).fill('tea');

		expect(formEntries(form)).toEqual([['q', 'tea']]);
	});

	it('takes typing and clears after hydrating', async () => {
		const { form } = await hydrateFixture({ name: 'q', clearLabel: 'Clear search' });
		const search = page.getByRole('searchbox', { name: 'Search' });

		await focusByTab(search);
		await userEvent.keyboard('tea');
		await expect.element(search).toHaveValue('tea');
		expect(formEntries(form)).toEqual([['q', 'tea']]);

		await page.getByRole('button', { name: 'Clear search' }).click();
		await expect.element(search).toHaveValue('');
		expect(formEntries(form)).toEqual([['q', '']]);
	});
});
