import type { Attachment } from 'svelte/attachments';
import { onTestFinished } from 'vitest';

/**
 * Attaches `attachment` to `element` until the current test finishes, returning a function that
 * detaches it sooner. Detaching twice runs the cleanup once.
 */
export function attachUntilTestEnds<T extends Element>(
	attachment: Attachment<T>,
	element: T
): () => void {
	const cleanup = attachment(element);
	let attached = true;
	const detach = () => {
		if (attached && typeof cleanup === 'function') cleanup();
		attached = false;
	};
	onTestFinished(detach);
	return detach;
}
