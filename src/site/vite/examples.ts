import { readFile } from 'node:fs/promises';
import type { Plugin } from 'vite';
import { highlight } from './highlight.ts';

const query = '?example';
const prefix = '\0docs-example:';
// Ends in `.js`, so the Svelte plugin, which takes ids that end in `.svelte`, leaves it alone.
const suffix = '.example.js';

/** The module an `?example` import of `file` loads, given the file's source. */
export async function exampleModule(file: string, source: string): Promise<string> {
	const code = source.trimEnd();
	const html = await highlight(code, 'svelte');
	return [
		`export { default as component } from ${JSON.stringify(file)};`,
		`export const source = ${JSON.stringify(code)};`,
		`export const html = ${JSON.stringify(html)};`
	].join('\n');
}

/**
 * Serves `import * as example from './Example.svelte?example'`: the component, its source, and the
 * source highlighted at build time, so pages ship no highlighter.
 */
export function docsExamples(): Plugin {
	return {
		name: 'docs-examples',
		enforce: 'pre',
		async resolveId(source, importer) {
			if (!source.endsWith(query)) return;
			const resolved = await this.resolve(source.slice(0, -query.length), importer, {
				skipSelf: true
			});
			if (!resolved) return null;
			return prefix + resolved.id + suffix;
		},
		async load(id) {
			if (!id.startsWith(prefix)) return;
			const file = id.slice(prefix.length, -suffix.length);
			this.addWatchFile(file);
			return exampleModule(file, await readFile(file, 'utf8'));
		}
	};
}
