import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import TextFieldFixture from '../fixtures/TextFieldFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries, formOnPage } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof TextFieldFixture>;

const fixturePath = new URL('../fixtures/TextFieldFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(TextFieldFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	empty: {},
	'with a value': { value: 'ada@example.com' },
	'of another type': { type: 'email' },
	'named, while empty': { name: 'email' },
	'a named password': { type: 'password', value: 'secret', name: 'password' },
	'in a form': { value: 'ada@example.com', name: 'email', form: 'signup' },
	disabled: { value: 'ada@example.com', disabled: true, name: 'email' },
	required: { required: true },
	'with a description and error': {
		description: 'We never share it.',
		error: 'Enter an email address.'
	},
	'with a consumer aria-describedby': {
		description: 'We never share it.',
		error: 'Enter an email address.',
		'aria-describedby': 'privacy'
	},
	'with a consumer id': { id: 'email' },
	'as two instances': { copies: 2 }
};

describe('TextField hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			// By label: a password input has no ARIA role.
			expect(page.getByLabelText('Email').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('keeps its value after hydrating', async () => {
		await hydrateFixture({ value: 'ada@example.com' });

		await expect
			.element(page.getByRole('textbox', { name: 'Email' }))
			.toHaveValue('ada@example.com');
	});

	it('submits text typed before the page hydrates', async () => {
		const { form } = formOnPage();
		form.innerHTML = await commands.renderOnServer(fixturePath, { name: 'email' });

		await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');

		expect(formEntries(form)).toEqual([['email', 'ada@example.com']]);
	});

	it('takes typing after hydrating', async () => {
		const { form } = await hydrateFixture({ name: 'email' });
		const email = page.getByRole('textbox', { name: 'Email' });

		await focusByTab(email);
		await userEvent.keyboard('ada');

		await expect.element(email).toHaveValue('ada');
		expect(formEntries(form)).toEqual([['email', 'ada']]);
	});
});
