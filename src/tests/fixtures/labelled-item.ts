/** An option, tab or other labelled item whose value is its label in lower case. */
export const labelledItem = (label: string, disabled = false) => ({
	value: label.toLowerCase(),
	label,
	disabled
});
