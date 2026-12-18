import { flushSync } from 'svelte';
import { onTestFinished } from 'vitest';

/**
 * Records what `read` returns each time an effect reading it runs: once now, then once per change
 * that a `flushSync()` lets through. The effect stops when the test finishes.
 */
export function recordEffect<T>(read: () => T): T[] {
	const seen: T[] = [];
	const stop = $effect.root(() => {
		$effect(() => {
			seen.push(read());
		});
	});
	onTestFinished(stop);
	flushSync();
	return seen;
}
