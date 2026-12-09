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

/** The entries `form` would submit, as name and value pairs. */
export const formEntries = (form: HTMLFormElement) => [...new FormData(form)];

/** Clicks the page's Reset button. */
export const clickReset = () => userEvent.click(page.getByRole('button', { name: 'Reset' }));

/** Waits for a control to restore itself, which it does on a timer after the form resets. */
export const afterReset = () => wait();
