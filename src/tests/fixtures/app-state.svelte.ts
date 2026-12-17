import { SvelteURL } from 'svelte/reactivity';

/**
 * Stands in for SvelteKit's `$app/state` in a test that mocks it: `page.url` is reactive, as the
 * real one is, so a route following it sees each navigation the test makes.
 */
export const page = { url: new SvelteURL('http://localhost/') };

/** Moves `page.url` to `path`, as following a link or the back button would. */
export function visit(path: string): void {
	page.url.href = new SvelteURL(path, page.url).href;
}
