import type { ComboboxOption } from '#lib';

/** Options for combobox tests: two that start alike, and a disabled one. */
export const fruits: ComboboxOption[] = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'apricot', label: 'Apricot' },
	{ value: 'banana', label: 'Banana', disabled: true },
	{ value: 'blueberry', label: 'Blueberry' }
];

/** The fruits with a description on Apricot, for controls whose options can carry one. */
export const describedFruits = fruits.map((fruit) =>
	fruit.value === 'apricot' ? { ...fruit, description: 'Dried or fresh.' } : fruit
);
