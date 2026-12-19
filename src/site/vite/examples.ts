import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { highlight } from './highlight.ts';
import { importSpecifiers } from './imports.ts';

const query = '?example';
const prefix = '\0docs-example:';
// Ends in `.js`, so the Svelte plugin, which takes ids that end in `.svelte`, leaves it alone.
const suffix = '.example.js';

/** A file and its source. */
export interface SourceFile {
	file: string;
	source: string;
}

// A script or component in the same folder. An asset, such as Avatar's `./portrait.svg`, isn't code
// to read.
const localModule = /^\.\/[^/]+\.(?:ts|js|svelte)$/;

/**
 * The modules `example` imports from its own folder, and those they import from it in turn, in the
 * order first imported. Library imports, assets, and modules outside the folder are left out: the
 * reader copies only the example's own code.
 */
export async function localModules(
	example: SourceFile,
	read: (file: string) => Promise<string> = (file) => readFile(file, 'utf8')
): Promise<SourceFile[]> {
	const folder = path.dirname(example.file);
	const seen = new Set([example.file]);
	const modules: SourceFile[] = [];
	const queue = [example];
	for (let current = queue.shift(); current; current = queue.shift()) {
		for (const specifier of importSpecifiers(current.source)) {
			if (!localModule.test(specifier)) continue;
			const file = path.join(folder, specifier);
			if (seen.has(file)) continue;
			seen.add(file);
			const module = { file, source: await read(file) };
			modules.push(module);
			queue.push(module);
		}
	}
	return modules;
}

/** A file of an example, as its Code tab shows it. */
export interface HighlightedFile {
	/** The file's name, such as `toaster.ts`. */
	name: string;
	source: string;
	/** The source highlighted, ready for `{@html}`. */
	html: string;
}

async function highlighted({ file, source }: SourceFile): Promise<HighlightedFile> {
	const code = source.trimEnd();
	return {
		name: path.basename(file),
		source: code,
		html: await highlight(code, path.extname(file).slice(1))
	};
}

/**
 * The module an `?example` import of `file` loads, given the file's source and the `modules` it
 * imports from its folder.
 */
export async function exampleModule(
	file: string,
	source: string,
	modules: SourceFile[] = []
): Promise<string> {
	const example = await highlighted({ file, source });
	return [
		`export { default as component } from ${JSON.stringify(file)};`,
		`export const name = ${JSON.stringify(example.name)};`,
		`export const source = ${JSON.stringify(example.source)};`,
		`export const html = ${JSON.stringify(example.html)};`,
		`export const modules = ${JSON.stringify(await Promise.all(modules.map(highlighted)))};`
	].join('\n');
}

/**
 * Serves `import * as example from './Example.svelte?example'`: the component, its source, and the
 * source highlighted at build time, so pages ship no highlighter, and the same for each module the
 * example imports from its folder.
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
			const source = await readFile(file, 'utf8');
			const modules = await localModules({ file, source });
			for (const watched of [file, ...modules.map((module) => module.file)]) {
				this.addWatchFile(watched);
			}
			return exampleModule(file, source, modules);
		}
	};
}
