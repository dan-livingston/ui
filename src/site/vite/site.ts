import path from 'node:path';

/** The site's base path from `BASE_PATH`: `/ui` on GitHub Pages, empty when unset. */
export function basePath(env: string | undefined): '' | `/${string}` {
	if (!env) return '';
	if (!env.startsWith('/') || env.endsWith('/')) {
		throw new Error(`BASE_PATH must start with / and not end with one, got "${env}"`);
	}
	return env as `/${string}`;
}

/**
 * Vite aliases that resolve each of the package's `exports` to its source in `src/lib`, such as
 * `<name>/tokens.css` to `src/lib/styles/tokens.css`.
 */
export function packageAliases(
	name: string,
	exports: Record<string, string | { svelte: string }>,
	root: string
): { find: string; replacement: string }[] {
	return (
		Object.entries(exports)
			.map(([subpath, target]) => {
				const built = typeof target === 'string' ? target : target.svelte;
				const source = built.replace(/^\.\/dist\//, 'src/lib/').replace(/\.js$/, '.ts');
				return { find: name + subpath.slice(1), replacement: path.join(root, source) };
			})
			// An alias also matches the paths under it, so a subpath goes before the entry.
			.sort((a, b) => b.find.length - a.find.length)
	);
}
