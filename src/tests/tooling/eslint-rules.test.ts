import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const eslint = new ESLint();
// A real file, which type-aware linting needs; the text linted in its place is the test's own.
const example = 'src/routes/(docs)/components/button/examples/Basic.svelte';

const demo = 'src/demos/issue-tracker/UserMenu.svelte';

/** The rules an import of `specifier` in a docs example, or another file, breaks. */
async function rulesBroken(specifier: string, filePath = example): Promise<(string | null)[]> {
	const code = `<script lang="ts">\n\timport { Button } from '${specifier}';\n</script>\n\n<Button>Save</Button>\n`;
	const [result] = await eslint.lintText(code, { filePath });
	return result.messages.map((message) => message.ruleId);
}

describe('docs examples', () => {
	// The first lint builds the type-aware program, which takes seconds while the other tests run.
	beforeAll(() => rulesBroken('@dan-livingston/ui'), 60_000);

	// Readers copy examples into apps, where only the published name resolves.
	it.each([
		'#lib',
		'#lib/button/Button.svelte',
		'../../../../lib/index.js',
		'../../../../lib',
		'$lib',
		'$lib/button/Button.svelte',
		'@dan-livingston/ui/tokens.css'
	])('may not import the library as %s', async (specifier) => {
		expect(await rulesBroken(specifier)).toContain('no-restricted-imports');
	});

	it('may import the library by its published name', async () => {
		expect(await rulesBroken('@dan-livingston/ui')).not.toContain('no-restricted-imports');
	});
});

describe('demos', () => {
	beforeAll(() => rulesBroken('@dan-livingston/ui', demo), 60_000);

	// Readers copy a demo's code into apps, where only the published name resolves.
	it.each([
		'#lib',
		'#lib/button/Button.svelte',
		'../../lib/index.js',
		'$lib',
		'@dan-livingston/ui/tokens.css'
	])('may not import the library as %s', async (specifier) => {
		expect(await rulesBroken(specifier, demo)).toContain('no-restricted-imports');
	});

	it('may import the library by its published name', async () => {
		expect(await rulesBroken('@dan-livingston/ui', demo)).not.toContain('no-restricted-imports');
	});
});
