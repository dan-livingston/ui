import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import CheckboxFixture from '../fixtures/CheckboxFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof CheckboxFixture>;

const fixturePath = new URL('../fixtures/CheckboxFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(CheckboxFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	unchecked: {},
	'with its label hidden': { labelHidden: true },
	checked: { checked: true },
	indeterminate: { indeterminate: true },
	'indeterminate and checked': { indeterminate: true, checked: true },
	'in a form': { checked: true, name: 'news', form: 'signup' },
	'with a custom value': { checked: true, name: 'news', value: 'yes' },
	'unchecked in a form': { name: 'news' },
	disabled: { checked: true, disabled: true, name: 'news' },
	required: { required: true },
	'with a description and error': {
		description: 'Sent once a month.',
		error: 'Check this to continue.'
	},
	'with a consumer aria-labelledby': { 'aria-labelledby': 'list' },
	'with a consumer aria-describedby': {
		description: 'Sent once a month.',
		error: 'Check this to continue.',
		'aria-describedby': 'privacy'
	},
	'with a consumer id': { id: 'news' },
	'as two instances': { copies: 2 }
};

describe('Checkbox hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('checkbox').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('keeps its checked state after hydrating', async () => {
		await hydrateFixture({ checked: true });

		await expect.element(page.getByRole('checkbox', { name: 'Subscribe' })).toBeChecked();
	});

	it('is mixed once hydrated, when indeterminate', async () => {
		await hydrateFixture({ indeterminate: true });

		await expect.element(page.getByRole('checkbox', { name: 'Subscribe' })).toBePartiallyChecked();
	});

	it('toggles with the keyboard after hydrating', async () => {
		const { form } = await hydrateFixture({ name: 'news' });
		const news = page.getByRole('checkbox', { name: 'Subscribe' });

		await focusByTab(news);
		await userEvent.keyboard(' ');

		await expect.element(news).toBeChecked();
		expect([...new FormData(form)]).toEqual([['news', 'on']]);
	});
});
