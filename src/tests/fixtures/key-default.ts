import { onTestFinished } from 'vitest';

/**
 * Whether each `type` event the page gets from now on arrives with its default prevented, until
 * the current test finishes.
 */
export function defaultsPrevented(type: string) {
	const prevented: boolean[] = [];
	const listener = (event: Event) => prevented.push(event.defaultPrevented);
	window.addEventListener(type, listener);
	onTestFinished(() => {
		window.removeEventListener(type, listener);
	});
	return () => prevented;
}

/**
 * Whether the last key pressed reached the page with its default action still allowed. For keys
 * whose default action a test can't observe, such as Alt+Left going back.
 */
export function keyDefaultAllowed() {
	const prevented = defaultsPrevented('keydown');
	return () => {
		const last = prevented().at(-1);
		return last === undefined ? undefined : !last;
	};
}
