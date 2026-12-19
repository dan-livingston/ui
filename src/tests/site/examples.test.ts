import { readFileSync } from 'node:fs';
import path from 'node:path';
import { compile } from 'mdsvex';
import { create_highlight, load_default_languages } from 'mdsvex/highlight';
import type { Plugin } from 'vite';
import { describe, expect, it, vi } from 'vitest';
import {
	docsExamples,
	exampleModule,
	localModules,
	type HighlightedFile
} from '../../site/vite/examples.ts';
import { call } from '../fixtures/vite-plugin.ts';

/** The exports of a generated module, evaluated as data. */
function exportsOf(code: string) {
	const constants = Object.fromEntries(
		[...code.matchAll(/^export const (\w+) = (.*);$/gm)].map(([, name, value]) => [
			name,
			JSON.parse(value) as string | HighlightedFile[]
		])
	) as unknown as HighlightedFile & { modules: HighlightedFile[] };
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
		expect(exports.name).toBe('Basic.svelte');
		expect(exports.modules).toEqual([]);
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

describe('localModules', () => {
	const files: Record<string, string> = {
		'/x/a.ts': "import { b } from './b.ts';\nimport type { C } from './c.js';\nexport const a = b;",
		'/x/b.ts': "export * from './a.ts';\nexport const b = 1;",
		'/x/c.js': 'export {};',
		'/x/d.svelte': '<p>d</p>',
		'/x/setup.ts': 'export {};'
	};
	const reader = () => vi.fn((file: string) => Promise.resolve(files[file]));

	it('finds the modules an example imports from its folder, and theirs, once each in order', async () => {
		const source = `<script lang="ts">
	import { Button } from '@dan-livingston/ui';
	import D from './d.svelte';
	import { a } from './a.ts';
	import './setup.ts';
	import portrait from './portrait.svg';
	import '../shared.ts';
	import { e } from './nested/e.ts';
</script>`;
		const read = reader();
		const modules = await localModules({ file: '/x/Example.svelte', source }, read);
		const expected = ['/x/d.svelte', '/x/a.ts', '/x/setup.ts', '/x/b.ts', '/x/c.js'];
		expect(modules.map((module) => module.file)).toEqual(expected);
		expect(modules[1].source).toBe(files['/x/a.ts']);
		expect(read.mock.calls).toEqual(expected.map((file) => [file]));
	});

	it('finds nothing for an example that imports only the library', async () => {
		const source = "<script>\n\timport { Button } from '@dan-livingston/ui';\n</script>";
		expect(await localModules({ file: '/x/Example.svelte', source }, reader())).toEqual([]);
	});
});

describe('docsExamples', () => {
	const plugin: Plugin = docsExamples();
	const file = path.resolve('src/routes/(docs)/components/button/examples/Basic.svelte');

	/** What the plugin loads for an `?example` import of `example`. */
	async function load(example: string, addWatchFile = vi.fn()): Promise<string> {
		const resolve = () => Promise.resolve({ id: example });
		const id = (await call(
			plugin.resolveId,
			{ resolve },
			'./Example.svelte?example',
			'/x'
		)) as string;
		return (await call(plugin.load, { addWatchFile }, id)) as string;
	}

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
		const addWatchFile = vi.fn();
		const code = await load(file, addWatchFile);
		expect(exportsOf(code).component).toBe(file);
		expect(exportsOf(code).source).toContain('<Button');
		expect(addWatchFile).toHaveBeenCalledExactlyOnceWith(file);
		expect(await call(plugin.load, { addWatchFile }, file)).toBeUndefined();
	});

	it('adds each module the example imports from its folder, highlighted, and watches it', async () => {
		const folder = path.resolve('src/routes/(docs)/components/toast/examples');
		const toaster = path.join(folder, 'Toaster.svelte');
		const addWatchFile = vi.fn();
		const { modules } = exportsOf(await load(toaster, addWatchFile));
		expect(modules.map((module) => module.name)).toEqual(['drafts.ts', 'toaster.ts']);
		for (const module of modules) {
			const source = readFileSync(path.join(folder, module.name), 'utf8').trimEnd();
			expect(module.source).toBe(source);
			expect(module.html).toMatch(/^<pre class="twinkleplop language-ts"[^>]*><code>/);
			expect(module.html).toContain('<span class="tok keyword">import</span>');
		}
		expect(addWatchFile.mock.calls).toEqual(
			[toaster, ...modules.map((module) => path.join(folder, module.name))].map((f) => [f])
		);
	});

	it('adds no module for an example that imports only the library', async () => {
		expect(exportsOf(await load(file)).modules).toEqual([]);
	});
});
