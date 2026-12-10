import type { BreadcrumbItem } from '#lib';

/** A breadcrumb trail from the home page down to a component's page. */
export const trail: BreadcrumbItem[] = [
	{ label: 'Home', href: '/' },
	{ label: 'Docs', href: '/docs' },
	{ label: 'Components', href: '/docs/components' },
	{ label: 'Breadcrumb', href: '/docs/components/breadcrumb' }
];
