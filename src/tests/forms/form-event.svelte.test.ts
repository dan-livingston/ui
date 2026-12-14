import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { onFormEvent } from '#lib/forms/form-event.js';
import { addToBody, shadowTarget } from '../fixtures/add-to-body.js';
import { attachUntilTestEnds } from '../fixtures/attachment.js';

const formMarkup = '<form><button type="button">Control</button><button>Submit</button></form>';

const controlButton = () =>
	page.getByRole('button', { name: 'Control' }).element() as HTMLButtonElement;

const submitButton = () => page.getByRole('button', { name: 'Submit' });

function formWithControl() {
	const form = addToBody(formMarkup) as HTMLFormElement;
	return { form, control: controlButton() };
}

function attach(control: HTMLButtonElement) {
	const handle = vi.fn((_: HTMLButtonElement, event: Event) => {
		event.preventDefault();
	});
	const detach = attachUntilTestEnds(onFormEvent('submit', handle), control);
	return { handle, detach };
}

/** A mock the form's own `submit` listener calls, cancelling the navigation. */
function listenOnForm(form: HTMLFormElement) {
	const seen = vi.fn();
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		seen();
	});
	return seen;
}

describe('onFormEvent', () => {
	it('calls the handler with the control and event, before the form’s own listeners', async () => {
		const { form, control } = formWithControl();
		const { handle } = attach(control);
		const seen = listenOnForm(form);

		await userEvent.click(submitButton());

		expect(handle).toHaveBeenCalledExactlyOnceWith(control, expect.any(SubmitEvent));
		expect(seen).toHaveBeenCalledExactlyOnceWith();
		expect(handle.mock.invocationCallOrder[0]).toBeLessThan(seen.mock.invocationCallOrder[0]);
	});

	it('ignores another form', async () => {
		const control = addToBody('<button type="button">Control</button>') as HTMLButtonElement;
		const other = addToBody('<form><button>Submit</button></form>') as HTMLFormElement;
		const { handle } = attach(control);
		const seen = listenOnForm(other);

		await userEvent.click(submitButton());

		expect(seen).toHaveBeenCalledExactlyOnceWith();
		expect(handle).not.toHaveBeenCalled();
	});

	it('follows the form the control names by its form attribute', async () => {
		const control = addToBody(
			'<button type="button" form="later">Control</button>'
		) as HTMLButtonElement;
		const { handle } = attach(control);
		const form = addToBody('<form id="later"><button>Submit</button></form>') as HTMLFormElement;
		listenOnForm(form);

		await userEvent.click(submitButton());

		expect(handle).toHaveBeenCalledExactlyOnceWith(control, expect.any(SubmitEvent));
	});

	it('hears its form inside a shadow root, which the event doesn’t leave', async () => {
		const { target } = shadowTarget();
		target.innerHTML = formMarkup;
		const control = controlButton();
		const { handle } = attach(control);
		listenOnForm(control.form!);

		await userEvent.click(submitButton());

		expect(handle).toHaveBeenCalledExactlyOnceWith(control, expect.any(SubmitEvent));
	});

	it('stops listening once detached', async () => {
		const { form, control } = formWithControl();
		const { handle, detach } = attach(control);
		const seen = listenOnForm(form);
		detach();

		await userEvent.click(submitButton());

		expect(seen).toHaveBeenCalledExactlyOnceWith();
		expect(handle).not.toHaveBeenCalled();
	});
});
