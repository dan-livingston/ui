import { onTestFinished, vi } from 'vitest';

/** Fakes the timers `config` names, or every timer, until the current test finishes. */
export function fakeTimers(config?: Parameters<typeof vi.useFakeTimers>[0]): void {
	vi.useFakeTimers(config);
	onTestFinished(() => {
		vi.useRealTimers();
	});
}
