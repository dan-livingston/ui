import { describe, expect, it, onTestFinished, vi } from 'vitest';
import config from '../../../vite.config.ts';

const resolve = () => config({ command: 'serve', mode: 'test' });

describe('vite.config.ts', () => {
	// The overlay's file links open the editor, and a test's clicks can land on them.
	it('shows no error overlay over a test’s page', () => {
		expect(resolve().server?.hmr).toMatchObject({ overlay: false });
	});

	it('keeps the error overlay in the dev server', () => {
		vi.stubEnv('VITEST', undefined);
		onTestFinished(() => {
			vi.unstubAllEnvs();
		});
		expect(resolve().server?.hmr).toMatchObject({ overlay: true });
	});
});
