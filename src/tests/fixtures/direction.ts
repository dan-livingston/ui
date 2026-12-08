import { onTestFinished } from 'vitest';

/** Lays the whole page out right to left until the current test finishes. */
export function rightToLeftPage(): void {
	document.documentElement.dir = 'rtl';
	onTestFinished(() => document.documentElement.removeAttribute('dir'));
}
