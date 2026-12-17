import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const storyFiles = globSync('src/stories/**/*.stories.svelte');

// The `storybook-dark` project renders only stories tagged `dark`, so a component's dark look gets
// an axe check only from a story that renders it inside the `forced-dark` wrapper in the light pass.
describe('dark stories', () => {
	it('finds stories to check', () => {
		expect(storyFiles.length).toBeGreaterThan(0);
	});

	it.each(storyFiles)('%s renders a story in a forced-dark subtree', (file) => {
		expect(readFileSync(file, 'utf8')).toMatch(/class="[^"]*\bforced-dark\b/);
	});
});
