import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page } from 'vitest/browser';
import { restoreOnReset } from '#lib/forms/form-reset.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { afterReset, clickReset } from '../fixtures/form.js';

function attach(control: HTMLButtonElement) {
	const restore = vi.fn();
	const detach = restoreOnReset(restore)(control);
	onTestFinished(() => {
		if (typeof detach === 'function') detach();
	});
	return { restore, detach };
}

const formWithButton = () => {
	const form = addToBody(
		'<form><button type="button">Control</button><button type="reset">Reset</button></form>'
	) as HTMLFormElement;
	const button = page.getByRole('button', { name: 'Control' }).element() as HTMLButtonElement;
	return { form, button };
};

describe('restoreOnReset', () => {
	it('restores the control once its form has reset', async () => {
		const { form, button } = formWithButton();
		const field = form.appendChild(document.createElement('input'));
		field.defaultValue = 'initial';
		field.value = 'edited';
		const restore = vi.fn(() => field.value);
		const detach = restoreOnReset(restore)(button);
		onTestFinished(() => {
			if (typeof detach === 'function') detach();
		});

		// Reset from script, so nothing runs between it and the check that restore waits.
		form.reset();
		expect(restore).not.toHaveBeenCalled();
		await afterReset();

		expect(restore).toHaveBeenCalledExactlyOnceWith(button);
		expect(restore.mock.results[0].value).toBe('initial');
	});

	it('passes the control to restore', async () => {
		const { button } = formWithButton();
		const { restore } = attach(button);

		await clickReset();
		await afterReset();

		expect(restore).toHaveBeenCalledExactlyOnceWith(button);
	});

	it('ignores another form and a cancelled reset', async () => {
		const { form, button } = formWithButton();
		const other = addToBody('<form></form>') as HTMLFormElement;
		const { restore } = attach(button);
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		other.reset();
		await clickReset();
		await afterReset();

		expect(restore).not.toHaveBeenCalled();
	});

	it('follows the form the control names by its form attribute', async () => {
		const button = addToBody(
			'<button type="button" form="later">Control</button>'
		) as HTMLButtonElement;
		const { restore } = attach(button);
		addToBody('<form id="later"><button type="reset">Reset</button></form>');

		await clickReset();
		await afterReset();

		expect(restore).toHaveBeenCalledExactlyOnceWith(button);
	});

	it('stops listening once detached', async () => {
		const { button } = formWithButton();
		const { restore, detach } = attach(button);
		if (typeof detach === 'function') detach();

		await clickReset();
		await afterReset();

		expect(restore).not.toHaveBeenCalled();
	});
});
