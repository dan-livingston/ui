import { globSync } from 'node:fs';
import path from 'node:path';

/** Every component in `src/lib`, as a `/`-separated path. */
// Filtered rather than globbed as `[A-Z]*`: `globSync` ignores case on Windows and macOS.
export const libraryComponents = globSync('src/lib/**/*.svelte')
	.map((file) => file.replaceAll('\\', '/'))
	.filter((file) => /^[A-Z]/.test(path.posix.basename(file)));
