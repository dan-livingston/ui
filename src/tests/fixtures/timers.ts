import { flushSync } from 'svelte';
import { onTestFinished, vi } from 'vitest';

type FakeTimersConfig = NonNullable<Parameters<typeof vi.useFakeTimers>[0]>;

/** Fakes the timers `config` names, or every timer, until the current test finishes. */
export function fakeTimers(config?: FakeTimersConfig): void {
	vi.useFakeTimers(config);
	onTestFinished(() => {
		vi.useRealTimers();
	});
}

/**
 * Fakes the timers `toFake` names until the current test finishes, returning a way to advance them.
 * A component test whose behavior runs on a timer moves time this way rather than waiting it out,
 * which made such a test as slow as the time it covered.
 *
 * Vitest moves faked time on by itself, 50 ms for every 50 ms a `userEvent` or locator action takes,
 * and by its interval each time `expect.poll` or `expect.element` retries. So assert a timer's exact
 * end only where nothing between starting it and that end awaits one of those: a pause or resume
 * by a direct call (`showPage()`, an element's `click()`), not by `userEvent`.
 */
export function advanceableTimers(
	toFake: FakeTimersConfig['toFake'] = ['setTimeout', 'clearTimeout']
): (ms: number) => void {
	fakeTimers({ toFake });
	return (ms) => {
		// Svelte's pending effects first, so a pause or resume they start counts from now, and
		// after, so what the timers did is on the page.
		flushSync();
		vi.advanceTimersByTime(ms);
		flushSync();
	};
}
