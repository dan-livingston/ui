import type { SelectOption } from '#lib';

/** `length` options labelled "Option 0" onward, for lists long enough to scroll. */
export const manyOptions = (length: number): SelectOption[] =>
	Array.from({ length }, (_, index) => ({ value: `${index}`, label: `Option ${index}` }));
