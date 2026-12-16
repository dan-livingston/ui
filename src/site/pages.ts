/** The repository the site documents, and edits pages in. */
export const repository = 'https://github.com/dan-livingston/ui';

/**
 * The component folder whose page `file` is, `src/routes/(docs)/components/<folder>/+page.md`, on any
 * platform and with or without a query; undefined for any other file.
 */
export function componentOfPage(file: string): string | undefined {
	const path = file.split('?')[0].replaceAll('\\', '/');
	return /(?:^|\/)src\/routes\/\(docs\)\/components\/([^/]+)\/\+page\.md$/.exec(path)?.[1];
}

/** The page of the component in `src/lib/<folder>`, relative to the project root. */
export const componentPage = (folder: string) => `src/routes/(docs)/components/${folder}/+page.md`;
