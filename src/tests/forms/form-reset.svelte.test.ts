import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { restoreOnReset } from '#lib/forms/form-reset.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { attachUntilTestEnds } from '../fixtures/attachment.js';
import { afterReset, clickReset } from '../fixtures/form.js';

function attach(control: HTMLButtonElement) {
	const restore = vi.fn();
	const detach = attachUntilTestEnds(restoreOnReset<HTMLButtonElement>(restore), control);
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
		attachUntilTestEnds(restoreOnReset(restore), button);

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
		detach();

		await clickReset();
		await afterReset();

		expect(restore).not.toHaveBeenCalled();
	});
});
