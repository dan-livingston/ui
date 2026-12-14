import { expect, onTestFinished, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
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

/** The input or textarea element `field` locates, for its value, selection and validity. */
export const inputOf = <T extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement>(
	field: Locator
) => field.element() as T;

/** The entries `form` would submit, as name and value pairs. */
export const formEntries = (form: HTMLFormElement) => [...new FormData(form)];

/** Clicks the page's Reset button. */
export const clickReset = () => userEvent.click(page.getByRole('button', { name: 'Reset' }));

/** Waits for a control to restore itself, which it does on a timer after the form resets. */
export const afterReset = () => wait();

/**
 * Asserts a form field's description and error, those given, describe `control` as
 * `accessibleDescription`, without being or sitting in a live region, and that `marked`, the
 * control unless its role forbids `aria-invalid`, is marked invalid exactly when `invalid`.
 */
export async function expectFieldMessages(
	control: Locator,
	{ description, error }: { description?: string; error?: string },
	accessibleDescription: string,
	invalid: boolean,
	marked: Locator = control
): Promise<void> {
	await expect.element(control).toHaveAccessibleDescription(accessibleDescription);
	for (const text of [description, error].filter((part) => part !== undefined)) {
		expect(page.getByText(text).element().closest('[aria-live]')).toBeNull();
	}
	await expect.element(page.getByRole('status')).not.toBeInTheDocument();
	await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
	if (invalid) await expect.element(marked).toHaveAttribute('aria-invalid', 'true');
	else await expect.element(marked).not.toHaveAttribute('aria-invalid');
}

/** Asserts no attribute of any element in `container` holds `text`, such as a typed password. */
export function expectNotInAttributes(container: Element, text: string): void {
	const values = [...container.querySelectorAll('*')].flatMap((element) =>
		[...element.attributes].map((attribute) => attribute.value)
	);
	expect(values.filter((value) => value.includes(text))).toEqual([]);
}

/** Asserts the elements `parts` locate come in that order in the document. */
export function expectInDocumentOrder(...parts: Locator[]): void {
	const elements = parts.map((part) => part.element());
	for (const [index, element] of elements.slice(1).entries()) {
		expect(
			elements[index].compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING
		).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	}
}

/** The message the browser gives an empty required field, in its own language. */
export function requiredMessage(): string {
	const input = document.body.appendChild(document.createElement('input'));
	input.required = true;
	const message = input.validationMessage;
	input.remove();
	return message;
}

/** Types `text` into `field` and leaves it, so the field takes it, then forgets the calls `onchange` saw. */
export async function chooseByTyping(
	field: Locator,
	text: string,
	onchange: ReturnType<typeof vi.fn>
): Promise<void> {
	await field.fill(text);
	await userEvent.tab();
	onchange.mockClear();
}

/** The empty, so invalid, hidden input that carries `required` for `control`, beside it. */
export const hiddenConstraint = (control: Locator) =>
	control.element().parentElement!.querySelector<HTMLElement>(':invalid')!;

/**
 * Expects `form.reportValidity()` to find one invalid field and cancel its `invalid` event, so the
 * browser shows no message of its own, which no test can see.
 */
export async function expectInvalidPrevented(form: HTMLFormElement): Promise<void> {
	const prevented: boolean[] = [];
	form.addEventListener(
		'invalid',
		(event) => {
			queueMicrotask(() => prevented.push(event.defaultPrevented));
		},
		true
	);

	form.reportValidity();
	await expect.poll(() => prevented).toEqual([true]);
}
