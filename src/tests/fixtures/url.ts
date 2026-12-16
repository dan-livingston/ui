import { onTestFinished } from 'vitest';

/** Puts the page's URL back as it is now once the current test finishes, for a test that follows a link. */
export function restoreUrl(): void {
	const url = location.href;
	onTestFinished(() => history.replaceState(history.state, '', url));
}
