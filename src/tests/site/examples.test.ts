import path from 'node:path';
import { compile } from 'mdsvex';
import { create_highlight, load_default_languages } from 'mdsvex/highlight';
import type { Plugin } from 'vite';
import { describe, expect, it, vi } from 'vitest';
import { docsExamples, exampleModule } from '../../site/vite/examples.ts';
import { call } from '../fixtures/vite-plugin.ts';

/** The exports of a generated module, evaluated as data. */
function exportsOf(code: string): Record<string, string | undefined> {
	const constants = Object.fromEntries(
		[...code.matchAll(/^export const (\w+) = (.*);$/gm)].map(([, name, value]) => [
			name,
			JSON.parse(value) as string
		])
	);
	const component = /^export \{ default as component \} from (".*");$/m.exec(code)?.[1];
	return { ...constants, component: component && (JSON.parse(component) as string) };
}

const source = `<script lang="ts">
	let count = $state(0);
</script>

<button onclick={() => count++}>{count}</button>
`;

describe('exampleModule', () => {
	it('exports the component, its source and the source highlighted', async () => {
		const exports = exportsOf(await exampleModule('/x/Basic.svelte', source));
		expect(exports.component).toBe('/x/Basic.svelte');
		expect(exports.source).toBe(source.trimEnd());
		expect(exports.html).toMatch(/^<pre class="twinkleplop language-svelte"[^>]*><code>/);
	});

	it('highlights as mdsvex highlights a svelte fence, braces escaped', async () => {
		const { html } = exportsOf(await exampleModule('/x/Basic.svelte', source));
		const fence = compile('```svelte\n' + source.trimEnd() + '\n```', {
			highlight: create_highlight({ languages: await load_default_languages() })
		}).code;
		expect(html).toBe(fence);
		expect(html).not.toMatch(/[{}]/);
	});
});

describe('docsExamples', () => {
	const plugin: Plugin = docsExamples();
	const file = path.resolve('src/routes/(docs)/components/button/examples/Basic.svelte');

	it('resolves an ?example import to a module of its own, leaving other imports alone', async () => {
		const resolve = vi.fn(() => Promise.resolve({ id: file }));
		const id = (await call(
			plugin.resolveId,
			{ resolve },
			'./examples/Basic.svelte?example',
			'/x/+page.md'
		)) as string;
		expect(resolve).toHaveBeenCalledExactlyOnceWith('./examples/Basic.svelte', '/x/+page.md', {
			skipSelf: true
		});
		expect(id).not.toMatch(/\.svelte$/);
		expect(
			await call(plugin.resolveId, { resolve }, './examples/Basic.svelte', '/x/+page.md')
		).toBeUndefined();
	});

	it('loads the example from its file, and watches it', async () => {
		const resolve = () => Promise.resolve({ id: file });
		const id = (await call(
			plugin.resolveId,
			{ resolve },
			'./Basic.svelte?example',
			'/x'
		)) as string;
		const addWatchFile = vi.fn();
		const code = (await call(plugin.load, { addWatchFile }, id)) as string;
		expect(exportsOf(code).component).toBe(file);
		expect(exportsOf(code).source).toContain('<Button');
		expect(addWatchFile).toHaveBeenCalledExactlyOnceWith(file);
		expect(await call(plugin.load, { addWatchFile }, file)).toBeUndefined();
	});
});
