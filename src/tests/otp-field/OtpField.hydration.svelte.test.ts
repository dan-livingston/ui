import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import OtpFieldFixture from '../fixtures/OtpFieldFixture.svelte';
import { textsOf } from '../fixtures/element-texts.js';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries, formOnPage } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof OtpFieldFixture>;

const fixturePath = new URL('../fixtures/OtpFieldFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(OtpFieldFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	empty: {},
	'with a value': { value: '4821' },
	'of another length': { length: 4 },
	alphanumeric: { characters: 'alphanumeric' },
	'named, while empty': { name: 'code' },
	'in a form': { value: '482913', name: 'code', form: 'sign-in' },
	disabled: { value: '4821', disabled: true, name: 'code' },
	required: { required: true },
	'with a description and error': {
		description: 'We texted it to you.',
		error: 'That code has expired.'
	},
	'with a consumer aria-describedby': {
		description: 'We texted it to you.',
		error: 'That code has expired.',
		'aria-describedby': 'resend'
	},
	'with a consumer id': { id: 'sms-code' },
	'as two instances': { copies: 2 }
};

describe('OtpField hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('textbox', { name: 'Code' }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits a code typed before the page hydrates', async () => {
		const { form } = formOnPage();
		form.innerHTML = await commands.renderOnServer(fixturePath, { name: 'code' });

		await page.getByRole('textbox', { name: 'Code' }).fill('482913');

		expect(formEntries(form)).toEqual([['code', '482913']]);
	});

	it('takes typing after hydrating, drawing it in the boxes', async () => {
		const { form } = await hydrateFixture({ name: 'code', echo: true });
		const code = page.getByRole('textbox', { name: 'Code' });

		await focusByTab(code);
		await userEvent.keyboard('48a2');

		await expect.element(code).toHaveValue('482');
		expect(formEntries(form)).toEqual([['code', '482']]);
		await expect.element(page.getByRole('status')).toHaveTextContent('482');
		const slots = textsOf([...code.element().closest('.otp-field')!.querySelectorAll('.slot')]);
		expect(slots).toEqual(['4', '8', '2', '', '', '']);
	});
});
