import type { NavigationMenuItem } from '#lib';

/** A site's top-level navigation: two links, with two sections of links between them. */
export const siteSections: NavigationMenuItem[] = [
	{ label: 'Home', href: '/' },
	{
		label: 'About',
		links: [
			{ label: 'Overview', href: '/about' },
			{ label: 'Team', href: '/about/team' },
			{ label: 'Careers', href: '/about/careers' }
		]
	},
	{
		label: 'Products',
		links: [
			{ label: 'Widgets', href: '/products/widgets' },
			{ label: 'Gadgets', href: '/products/gadgets' }
		]
	},
	{ label: 'Contact', href: '/contact' }
];
