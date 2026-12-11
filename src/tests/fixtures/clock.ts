import { vi } from 'vitest';
import { fakeTimers } from './timers.js';

/** Stops the clock at `time` until the current test finishes. Timers still run as usual. */
export function setClock(time: Date): void {
	fakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(time);
}
