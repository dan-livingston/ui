import type { ComboboxOption } from '#lib';

/** Options for combobox tests: two that start alike, and a disabled one. */
export const fruits: ComboboxOption[] = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'apricot', label: 'Apricot' },
	{ value: 'banana', label: 'Banana', disabled: true },
	{ value: 'blueberry', label: 'Blueberry' }
];
