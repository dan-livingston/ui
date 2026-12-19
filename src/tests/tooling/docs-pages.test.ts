import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'svelte/compiler';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import packageJson from '../../../package.json' with { type: 'json' };
import { componentPage as pageOf } from '../../site/pages.ts';
import { readApi } from '../../site/vite/api.ts';
import { parseTokens } from '../../site/vite/tokens.ts';
import { declarationsOf } from '../fixtures/css.js';
import { attributeText } from '../fixtures/svelte-ast.js';

const index = 'src/lib/index.ts';
const source = ts.createSourceFile(index, readFileSync(index, 'utf8'), ts.ScriptTarget.ESNext);

/** Every name `src/lib/index.ts` exports, with the module it comes from. */
const exported = source.statements.filter(ts.isExportDeclaration).flatMap((statement) => {
	const from = (statement.moduleSpecifier as ts.StringLiteral).text;
	const clause = statement.exportClause as ts.NamedExports;
	return clause.elements.map((element) => ({ name: element.name.text, from }));
});

const components = exported.filter(({ from }) => from.endsWith('.svelte'));

/** The component's folder in `src/lib`, from the module it's exported from, as `readApi` reads it. */
const folderOf = (from: string) => from.split('/')[1];

/**
 * The folders whose API reference a page renders, with `<Api module="…" />`: a component's on its
 * own page, a module with no component, such as `color-scheme`, on the guide that covers it.
 */
const documentedFolders = new Set(
	globSync('src/routes/**/+page.md').flatMap((page) =>
		[...readFileSync(page, 'utf8').matchAll(/<Api\s+module="([\w-]+)"/g)].map((m) => m[1])
	)
);

const api = readApi(path.resolve(index));

/** Every name the API reference of a documented folder shows. */
const documentedNames = new Set(
	Object.entries(api)
		.filter(([folder]) => documentedFolders.has(folder))
		.flatMap(([, reference]) => [
			...reference.components.flatMap((component) => [component.name, component.propsType]),
			...reference.exports.map((entry) => entry.name)
		])
);

describe('docs pages', () => {
	it('finds components to check', () => {
		expect(components.length).toBeGreaterThan(0);
	});

	// A component counts as done only once it has a docs page.
	it.each(components)('$name has a page under src/routes/(docs)/components', ({ from }) => {
		expect(existsSync(pageOf(folderOf(from)))).toBe(true);
	});

	it.each(exported.map(({ name }) => name))('%s appears on a page’s API reference', (name) => {
		expect(documentedNames.has(name)).toBe(true);
	});

	// Forms only for form controls, which take a `form`; some take a name per value in place of `name`.
	it.each(components)('$name’s page has its sections in order', ({ name, from }) => {
		const folder = folderOf(from);
		const page = readFileSync(pageOf(folder), 'utf8');
		const headings = [...page.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
		const isFormControl = api[folder].components.some((component) =>
			component.props.some((prop) => prop.name === 'form')
		);
		expect(headings).toEqual([
			'Import',
			'Usage',
			'Accessibility',
			...(isFormControl ? ['Forms'] : []),
			'Theming',
			'API'
		]);
		const title = page.search(new RegExp(`^# ${name}$`, 'm'));
		expect(title).toBeGreaterThan(-1);
		const hero = page.indexOf('<Example ', title);
		expect(hero).toBeGreaterThan(title);
		expect(hero).toBeLessThan(page.indexOf('## Import'));
	});

	// The hero, also the landing page's card, shows the component alone: no output text or wrapper.
	// A component that opens from a trigger, such as Dialog, needs the trigger Button beside it.
	it.each(components)('$name’s hero example holds nothing but library components', ({ from }) => {
		const hero = path.join(path.dirname(pageOf(folderOf(from))), 'examples/Basic.svelte');
		const { fragment } = parse(readFileSync(hero, 'utf8'), { modern: true });
		const library = new Set(exported.map(({ name }) => name));
		const others = fragment.nodes
			.filter((node) => !(node.type === 'Text' && node.data.trim() === ''))
			.filter((node) => !(node.type === 'Component' && library.has(node.name)))
			.map((node) => node.type);
		expect(others).toEqual([]);
	});

	// The form controls' Form examples show the recommended form layout: the fields in a FieldGroup,
	// with the buttons in its actions row, and no layout of their own. Dialog's and Wizard's aren't
	// form controls' examples: Dialog's form is a single native input, and Wizard's fields sit in its panels.
	it.each([
		'calendar',
		'checkbox',
		'color-picker',
		'combobox',
		'date-picker',
		'date-range-picker',
		'listbox',
		'number-field',
		'otp-field',
		'password-field',
		'radio-group',
		'range-calendar',
		'search-field',
		'select',
		'slider',
		'switch',
		'text-area',
		'text-field',
		'time-field'
	])('%s’s Form example lays out its form with FieldGroup', (folder) => {
		const example = path.join(path.dirname(pageOf(folder)), 'examples/Form.svelte');
		const root = parse(readFileSync(example, 'utf8'), { modern: true });
		const form = root.fragment.nodes.find(
			(node) => node.type === 'RegularElement' && node.name === 'form'
		);
		const [group, ...others] =
			form?.type === 'RegularElement'
				? form.fragment.nodes.filter((node) => !(node.type === 'Text' && node.data.trim() === ''))
				: [];
		expect(group?.type === 'Component' && group.name).toBe('FieldGroup');
		expect(others).toEqual([]);
		const children = group?.type === 'Component' ? group.fragment.nodes : [];
		const actions = children.find(
			(node) => node.type === 'SnippetBlock' && node.expression.name === 'actions'
		);
		const componentsIn = (nodes: typeof children) =>
			nodes.flatMap((node) => (node.type === 'Component' ? [node] : []));
		expect(componentsIn(children).map((node) => node.name)).not.toContain('Button');
		// Reset first, so the submit button sits at the end of the row, where the eye finishes.
		const typeOf = (node: (typeof children)[number]) =>
			node.type === 'Component' &&
			attributeText(
				node.attributes.flatMap((attribute) =>
					attribute.type === 'Attribute' && attribute.name === 'type' ? [attribute.value] : []
				)[0]
			);
		const buttons = componentsIn(actions?.type === 'SnippetBlock' ? actions.body.nodes : []);
		expect(buttons.map((node) => [node.name, typeOf(node)])).toEqual([
			['Button', 'reset'],
			['Button', 'submit']
		]);
		// FieldGroup sets the gap and the fields' widths, so no layout of the form's own is left.
		const properties = declarationsOf(root.css?.content.styles ?? '').map((d) => d.property);
		expect(
			properties.filter((property) => /^(display|gap|justify-items|grid)/.test(property))
		).toEqual([]);
	});

	it.each(components)(
		'$name’s Accessibility section links its APG pattern, or its WAI-ARIA role, and lists its keys',
		({ from }) => {
			const page = readFileSync(pageOf(folderOf(from)), 'utf8');
			const section = page.split(/^## /m).find((part) => part.startsWith('Accessibility'));
			// A component with no APG pattern even close links its role instead (components.md).
			expect(section).toMatch(
				/\(https:\/\/www\.w3\.org\/(WAI\/ARIA\/apg\/patterns\/[\w-]+\/|TR\/wai-aria-1\.2\/#[\w-]+)\)/
			);
			expect(section).toMatch(/^\| Key\s+\| Action\s+\|$/m);
		}
	);

	// Install commands and imports read the name from package.json, so a rename can't leave them behind.
	it.each(globSync('src/routes/**/+page.md'))(
		'%s never writes the package name by hand',
		(file) => {
			expect(readFileSync(file, 'utf8')).not.toContain(packageJson.name);
		}
	);

	it('declares every token a component reads, so each one links to its row on the Tokens page', () => {
		const declared = new Set(
			parseTokens(readFileSync('src/lib/styles/tokens.css', 'utf8')).flatMap((group) =>
				group.tokens.map((token) => token.name)
			)
		);
		const read = Object.values(api).flatMap((reference) =>
			reference.components.flatMap((component) => component.tokens)
		);
		expect(read.length).toBeGreaterThan(0);
		expect(read.filter((token) => !declared.has(token))).toEqual([]);
	});
});
