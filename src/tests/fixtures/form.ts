import { onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { wait } from './wait.js';

/**
 * An empty form on the page until the current test finishes, with a submit spy that cancels the
 * navigation a submit would cause.
 */
export function formOnPage() {
	const form = document.body.appendChild(document.createElement('form'));
	onTestFinished(() => {
		form.remove();
	});
	const onsubmit = vi.fn((event: SubmitEvent) => {
		event.preventDefault();
	});
	form.addEventListener('submit', onsubmit);
	return { form, onsubmit };
}

const buttonNames = { reset: 'Reset', submit: 'Submit' };

/** Appends a button of each type to `form`, named Reset or Submit, for `clickReset` and the like. */
export function addFormButtons(
	form: HTMLFormElement,
	...types: (keyof typeof buttonNames)[]
): void {
	for (const type of types) {
		form.insertAdjacentHTML('beforeend', `<button type="${type}">${buttonNames[type]}</button>`);
	}
}

/** The entries `form` would submit, as name and value pairs. */
export const formEntries = (form: HTMLFormElement) => [...new FormData(form)];

/** Clicks the page's Reset button. */
export const clickReset = () => userEvent.click(page.getByRole('button', { name: 'Reset' }));

/** Waits for a control to restore itself, which it does on a timer after the form resets. */
export const afterReset = () => wait();
