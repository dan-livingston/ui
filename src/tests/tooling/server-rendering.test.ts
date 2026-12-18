import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { libraryComponents as components } from '../fixtures/library-files.js';

/** The tests a component in `src/lib` needs to prove it renders on the server and hydrates. */
const serverTests = (component: string) => {
	const testDir = path.posix.dirname(component).replace(/^src\/lib/, 'src/tests');
	const name = path.posix.basename(component, '.svelte');
	return [`${testDir}/${name}.server.test.ts`, `${testDir}/${name}.hydration.svelte.test.ts`];
};

describe('server rendering', () => {
	it('finds components to check', () => {
		expect(components.length).toBeGreaterThan(0);
	});

	it.each(components)('%s has a server render test and a hydration test', (component) => {
		expect(serverTests(component).filter((test) => !existsSync(test))).toEqual([]);
	});
});
