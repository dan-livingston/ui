import { onTestFinished } from 'vitest';
import { addToBody } from './add-to-body.js';

/** Lays the whole page out right to left until the current test finishes. */
export function rightToLeftPage(): void {
	document.documentElement.dir = 'rtl';
	onTestFinished(() => document.documentElement.removeAttribute('dir'));
}

/** A right-to-left subtree on a left-to-right page, to render a component into. */
export function rightToLeftSubtree(): HTMLElement {
	return addToBody('<div dir="rtl"></div>') as HTMLElement;
}
