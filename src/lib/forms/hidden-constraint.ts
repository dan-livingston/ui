/**
 * Handles `invalid` on a hidden input that carries a native constraint for a control that can't,
 * such as a button: cancels the browser's message, which would point at an input no one sees,
 * calls `focus` when the input is its form's first invalid field, and returns the message for the
 * control to show as its error.
 */
export function takeInvalid(
	event: Event & { currentTarget: HTMLInputElement },
	focus: () => void
): string {
	event.preventDefault();
	const input = event.currentTarget;
	const controls = [...(input.form?.elements ?? [])] as HTMLInputElement[];
	const firstInvalid = controls.find((control) => control.willValidate && !control.validity.valid);
	if (firstInvalid === input) focus();
	return input.validationMessage;
}

export interface HiddenConstraintProps {
	/** What the input holds: the control's value or a stand-in for it, empty while it has none. */
	value: string;
	form?: string;
	disabled?: boolean;
	/** Moves focus to the control's own focus target. */
	focus: () => void;
	/** Receives the browser's message when a submit or a validity check finds the input empty. */
	onmessage: (message: string) => void;
}
