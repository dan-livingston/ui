import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import TextAreaFixture from '../fixtures/TextAreaFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries, formOnPage } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof TextAreaFixture>;

const fixturePath = new URL('../fixtures/TextAreaFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(TextAreaFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	empty: {},
	'with a value': { value: 'Dear Ada,\nThanks!' },
	'with a value starting on a new line': { value: '\nThanks!' },
	'named, while empty': { name: 'message' },
	'in a form': { value: 'Hi', name: 'message', form: 'contact' },
	disabled: { value: 'Hi', disabled: true, name: 'message' },
	required: { required: true },
	'with a description and error': {
		description: 'We reply within a day.',
		error: 'Write a message.'
	},
	'with a consumer aria-describedby': {
		description: 'We reply within a day.',
		error: 'Write a message.',
		'aria-describedby': 'tone'
	},
	'with a consumer id': { id: 'note' },
	'as two instances': { copies: 2 }
};

describe('TextArea hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('textbox', { name: 'Message' }).all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('keeps its value, across lines, after hydrating', async () => {
		await hydrateFixture({ value: 'Dear Ada,\nThanks!' });

		await expect
			.element(page.getByRole('textbox', { name: 'Message' }))
			.toHaveValue('Dear Ada,\nThanks!');
	});

	it('submits text typed before the page hydrates', async () => {
		const { form } = formOnPage();
		form.innerHTML = await commands.renderOnServer(fixturePath, { name: 'message' });

		await page.getByRole('textbox', { name: 'Message' }).fill('Hi');

		expect(formEntries(form)).toEqual([['message', 'Hi']]);
	});

	it.each(['\nThanks!', '\n\nThanks!', '\r\nThanks!'])(
		'keeps a value’s leading line break before and after hydrating (%j)',
		async (value) => {
			const { form } = formOnPage();
			form.innerHTML = await commands.renderOnServer(fixturePath, { value, name: 'message' });
			const expected = value.replace('\r\n', '\n');

			expect(formEntries(form)).toEqual([['message', expected]]);

			form.remove();
			await hydrateFixture({ value, name: 'message' });
			await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveValue(expected);
		}
	);

	it('takes typing after hydrating', async () => {
		const { form } = await hydrateFixture({ name: 'message', echo: true });
		const message = page.getByRole('textbox', { name: 'Message' });

		await focusByTab(message);
		await userEvent.keyboard('Hi{Enter}Ada');

		await expect.element(message).toHaveValue('Hi\nAda');
		expect(formEntries(form)).toEqual([['message', 'Hi\nAda']]);
		// A native textarea takes typing on its own; the bound value shows the component does too.
		await expect.element(page.getByRole('status')).toHaveTextContent('Hi Ada');
	});
});
