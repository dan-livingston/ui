import type { TabsItem } from '#lib';

/** Tabs for tab tests: a disabled one between enabled ones. */
export const planets: TabsItem[] = [
	{ value: 'mercury', label: 'Mercury' },
	{ value: 'venus', label: 'Venus' },
	{ value: 'earth', label: 'Earth', disabled: true },
	{ value: 'mars', label: 'Mars' }
];
