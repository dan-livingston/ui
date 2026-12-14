import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import PasswordFieldFixture from '../fixtures/PasswordFieldFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries, formOnPage } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof PasswordFieldFixture>;

const fixturePath = new URL('../fixtures/PasswordFieldFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(PasswordFieldFixture, fixturePath, props);

const passwordField = () => page.getByLabelText('Password', { exact: true });

const states: Record<string, FixtureProps> = {
	empty: {},
	'with a value': { value: 'hunter22' },
	'with a show label': { showLabel: 'Show password' },
	shown: { value: 'hunter22', visible: true, showLabel: 'Show password' },
	'for a new password': { autocomplete: 'new-password' },
	'named, while empty': { name: 'password' },
	'in a form': { value: 'hunter22', name: 'password', form: 'account' },
	disabled: { value: 'hunter22', disabled: true, name: 'password', showLabel: 'Show password' },
	required: { required: true },
	'with a description and error': {
		description: 'At least 12 characters.',
		error: 'That password is too short.'
	},
	'with a consumer aria-describedby': {
		description: 'At least 12 characters.',
		error: 'That password is too short.',
		'aria-describedby': 'tips'
	},
	'with a consumer id': { id: 'account-password', showLabel: 'Show password' },
	'as two instances': { copies: 2 }
};

describe('PasswordField hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByLabelText('Password', { exact: true }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits text typed before the page hydrates', async () => {
		const { form } = formOnPage();
		form.innerHTML = await commands.renderOnServer(fixturePath, { name: 'password' });

		await passwordField().fill('hunter22');

		expect(formEntries(form)).toEqual([['password', 'hunter22']]);
	});

	it('takes typing and shows the password after hydrating', async () => {
		const { form } = await hydrateFixture({ name: 'password', showLabel: 'Show password' });
		const password = passwordField();

		await focusByTab(password);
		await userEvent.keyboard('hunter22');
		await expect.element(password).toHaveValue('hunter22');
		expect(formEntries(form)).toEqual([['password', 'hunter22']]);

		await page.getByRole('button', { name: 'Show password' }).click();
		await expect.element(password).toHaveAttribute('type', 'text');
		expect(formEntries(form)).toEqual([['password', 'hunter22']]);
	});
});
