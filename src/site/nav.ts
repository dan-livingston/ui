import type { PluginData } from 'mdsvex';

/** What a `?data` import of a page gives. */
export interface PageData {
	metadata?: Record<string, unknown>;
	plugin_data?: PluginData;
}

export interface NavPage {
	/** The route, such as `/components/tabs`, without the base path. */
	route: string;
	title: string;
}

export interface NavSection {
	title: string;
	pages: NavPage[];
}

/** The sidebar's sections, in order. */
export const sections = ['Getting started', 'Guides', 'Components'] as const;

/** `/src/routes/components/tabs/+page.md` → `/components/tabs`. */
export function routeOf(file: string): string {
	const route = file.replace(/^.*?\/src\/routes/, '').replace(/\/\+page\.md$/, '');
	return route || '/';
}

/** The title of a page: its frontmatter's, or its first `#` heading's. */
export function titleOf(page: PageData): string | undefined {
	const title = page.metadata?.title ?? page.plugin_data?.page?.title;
	return typeof title === 'string' ? title : undefined;
}

/**
 * The sidebar for every page under `src/routes` but the landing page, which the site name links
 * to. A page's frontmatter names its `section`, and an `order` puts it ahead of the pages with
 * none, which are listed alphabetically.
 */
export function buildNav(pages: Record<string, PageData>): NavSection[] {
	const entries = Object.entries(pages)
		.map(([file, page]) => ({ file, route: routeOf(file), page }))
		.filter(({ route }) => route !== '/')
		.map(({ file, route, page }) => {
			const title = titleOf(page);
			const section = page.metadata?.section;
			const order = page.metadata?.order;
			if (!title) throw new Error(`${file} has no title: give it a # heading`);
			if (!sections.includes(section as (typeof sections)[number])) {
				throw new Error(
					`${file} needs a section in its frontmatter: one of ${sections.join(', ')}`
				);
			}
			if (order !== undefined && typeof order !== 'number') {
				throw new Error(`${file} has an order that isn't a number`);
			}
			return { route, title, section, order: order ?? Infinity };
		});

	return sections
		.map((title) => ({
			title,
			pages: entries
				.filter((entry) => entry.section === title)
				.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
				.map(({ route, title }) => ({ route, title }))
		}))
		.filter((section) => section.pages.length > 0);
}
