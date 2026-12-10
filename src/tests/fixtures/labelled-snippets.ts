import { createRawSnippet } from 'svelte';
import type { LabelledItem } from '#lib/list-navigation/list-navigation.js';

/** A panel snippet for a tab, item or the like that reads "<label> panel". */
export const labelPanel = createRawSnippet((item: () => LabelledItem) => ({
	render: () => `<p>${item().label} panel</p>`
}));

/** A snippet that renders an item's label in bold, in place of the plain label. */
export const strongLabel = createRawSnippet((item: () => Pick<LabelledItem, 'label'>) => ({
	render: () => `<strong>${item().label}</strong>`
}));
