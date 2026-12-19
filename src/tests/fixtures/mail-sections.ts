import { createRawSnippet } from 'svelte';
import type { NavListLink, NavListSection } from '#lib';

/** A link with a count of the messages behind it, which a trailing snippet shows. */
export interface CountedLink extends NavListLink {
	count: number;
}

/** A mail app's sidebar: a list with no heading, then a list of folders under one. */
export const mailSections: NavListSection<CountedLink>[] = [
	{
		links: [
			{ label: 'Inbox', href: '/inbox', count: 12 },
			{ label: 'Drafts', href: '/drafts', count: 3 }
		]
	},
	{
		heading: 'Folders',
		links: [
			{ label: 'Receipts', href: '/folders/receipts', count: 40 },
			{ label: 'Travel', href: '/folders/travel', count: 7 }
		]
	}
];

/**
 * A trailing snippet that shows a link's count. It takes any link, as NavList's props do when its
 * link type isn't inferred, and reads the count back out.
 */
export const countOf = createRawSnippet((link: () => NavListLink) => ({
	render: () => `<span>${(link() as CountedLink).count}</span>`
}));
