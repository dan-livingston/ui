export interface ComboboxOption {
	value: string;
	label: string;
	disabled?: boolean;
}

export type ComboboxFilter = (option: ComboboxOption, query: string) => boolean;

export const labelContains: ComboboxFilter = (option, query) =>
	option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

/**
 * Returns the index of the next enabled option after `from` in the direction of `step`,
 * wrapping around the ends, or -1 if every option is disabled.
 * Pass `from` = -1 to start from the edge that `step` points away from.
 */
export function nextEnabledIndex(
	options: readonly ComboboxOption[],
	from: number,
	step: 1 | -1
): number {
	const count = options.length;
	const start = from === -1 && step === -1 ? count : from;

	for (let offset = 1; offset <= count; offset++) {
		const index = (((start + step * offset) % count) + count) % count;
		if (!options[index].disabled) return index;
	}

	return -1;
}
