import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { collectImportBindings, loadConfig, parseModule } from 'storybook/internal/csf-tools';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);

function exportsPreview(addon: string): boolean {
	const manifest = JSON.parse(readFileSync(require.resolve(`${addon}/package.json`), 'utf8')) as {
		exports?: Record<string, unknown>;
	};
	return './preview' in (manifest.exports ?? {});
}

/** The packages whose imports `preview.ts` calls in `definePreview({ addons })`. */
function registeredAddons(preview: string): string[] {
	const imports = collectImportBindings(parseModule(preview).program);
	const addons = loadConfig(preview).parse().getFieldNode(['addons']);
	if (addons?.type !== 'ArrayExpression') return [];
	return addons.elements.flatMap((element) => {
		if (element?.type !== 'CallExpression' || element.callee.type !== 'Identifier') return [];
		const binding = imports.get(element.callee.name);
		return binding ? [binding.importId] : [];
	});
}

const main = loadConfig(readFileSync('.storybook/main.ts', 'utf8')).parse();
const withPreview = (main.getNamesFromPath(['addons']) ?? []).filter(exportsPreview);
const registered = registeredAddons(readFileSync('.storybook/preview.ts', 'utf8'));

// With CSF Next factories, an addon's preview annotations load only from `definePreview`, not from `main.ts`.
describe('storybook addons', () => {
	it('finds addons with preview annotations', () => {
		expect(withPreview).toContain('@storybook/addon-docs');
	});

	it('reads the addons definePreview calls', () => {
		const source = `import a11y from '@storybook/addon-a11y';
import { docs } from '@storybook/addon-docs';
export default definePreview({ addons: [a11y({ rules: [] }), docs()] });`;
		expect(registeredAddons(source)).toEqual(['@storybook/addon-a11y', '@storybook/addon-docs']);
	});

	it.each(withPreview)('registers %s in definePreview', (addon) => {
		expect(registered).toContain(addon);
	});
});
