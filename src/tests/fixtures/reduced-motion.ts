import { onTestFinished } from 'vitest';
import { commands } from 'vitest/browser';

/** Emulates a user who asked for reduced motion until the current test finishes. */
export async function reduceMotion(): Promise<void> {
	await commands.emulateMedia({ reducedMotion: 'reduce' });
	onTestFinished(() => commands.emulateMedia({ reducedMotion: 'no-preference' }));
}
