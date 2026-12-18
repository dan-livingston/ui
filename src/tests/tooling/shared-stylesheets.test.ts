import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { libraryComponents } from '../fixtures/library-files.js';

// Tests load every component through `#lib`, so one component's import would hide another's
// missing one; an app that imports a single component gets only the stylesheets it imports.
describe('shared stylesheets', () => {
	const users = libraryComponents.filter((file) =>
		readFileSync(file, 'utf8').includes('data-ui-visually-hidden')
	);

	it('finds components that hide text with visually-hidden.css', () => {
		expect(users.length).toBeGreaterThan(0);
	});

	it.each(users)('%s imports visually-hidden.css itself', (file) => {
		expect(readFileSync(file, 'utf8')).toContain(
			"import '../visually-hidden/visually-hidden.css';"
		);
	});
});
