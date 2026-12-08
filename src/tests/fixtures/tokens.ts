import { onTestFinished } from 'vitest';

/** Overrides a design token on the page's root until the current test finishes. */
export function overrideToken(token: string, value: string): void {
	document.documentElement.style.setProperty(token, value);
	onTestFinished(() => {
		document.documentElement.style.removeProperty(token);
	});
}
