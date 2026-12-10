import { onTestFinished } from 'vitest';

/**
 * Whether the last key pressed reached the page with its default action still allowed. For keys
 * whose default action a test can't observe, such as Alt+Left going back.
 */
export function keyDefaultAllowed() {
	let allowed: boolean | undefined;
	const onkeydown = (event: KeyboardEvent) => {
		allowed = !event.defaultPrevented;
	};
	window.addEventListener('keydown', onkeydown);
	onTestFinished(() => {
		window.removeEventListener('keydown', onkeydown);
	});
	return () => allowed;
}
