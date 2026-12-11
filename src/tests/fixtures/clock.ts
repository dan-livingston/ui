import { onTestFinished, vi } from 'vitest';

/** Stops the clock at `time` until the current test finishes. Timers still run as usual. */
export function setClock(time: Date): void {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(time);
	onTestFinished(() => {
		vi.useRealTimers();
	});
}
