import { onTestFinished, vi } from 'vitest';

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
