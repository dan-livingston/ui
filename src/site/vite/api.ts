import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'svelte/compiler';
import ts from 'typescript';
import { importSpecifiers } from './imports.ts';
import { virtualModule } from './virtual.ts';

export interface ApiProp {
	name: string;
	/** The type as written, or a callback type alias spelt out as its signature. */
	type: string;
	/** The default as written in the component, absent when it has none. */
	default?: string;
	bindable: boolean;
	required: boolean;
	doc?: string;
}

export interface ApiComponent {
	name: string;
	/** The name of its props interface, such as `ComboboxProps`. */
	propsType: string;
	props: ApiProp[];
	/** The element that receives every other attribute, and the attributes it leaves out. */
	inherited?: { element: string; except: string[] };
	/** Every `--ui-*` token the component's styles read, its own and those of what it imports. */
	tokens: string[];
}

export interface ApiExport {
	name: string;
	signature: string;
	doc?: string;
}

/** The API of one component folder in `src/lib`, documented on that component's page. */
export interface ApiModule {
	components: ApiComponent[];
	exports: ApiExport[];
}

const flags =
	ts.TypeFormatFlags.NoTruncation |
	ts.TypeFormatFlags.InTypeAlias |
	ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType;

const compilerOptions: ts.CompilerOptions = {
	strict: true,
	noEmit: true,
	target: ts.ScriptTarget.ESNext,
	module: ts.ModuleKind.ESNext,
	moduleResolution: ts.ModuleResolutionKind.Bundler,
	skipLibCheck: true
};

function docOf(symbol: ts.Symbol, checker: ts.TypeChecker): string | undefined {
	return ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim() || undefined;
}

/** The text of a Svelte component's instance `<script>`, as Svelte's parser reads it. */
function instanceScript(svelte: string): string {
	const { instance } = parse(svelte, { modern: true });
	if (!instance) throw new Error('The component has no instance script');
	// Svelte's parser gives every node its offsets, though the estree types leave them out.
	const { start, end } = instance.content as typeof instance.content & {
		start: number;
		end: number;
	};
	return svelte.slice(start, end);
}

/** The defaults and bindable props of the `$props()` destructuring in a component's script. */
function readDefaults(script: string) {
	const source = ts.createSourceFile('component.ts', script, ts.ScriptTarget.ESNext, true);
	const defaults = new Map<string, string>();
	const bindable = new Set<string>();
	const visit = (node: ts.Node) => {
		if (
			ts.isVariableDeclaration(node) &&
			ts.isObjectBindingPattern(node.name) &&
			node.initializer &&
			ts.isCallExpression(node.initializer) &&
			node.initializer.expression.getText(source) === '$props'
		) {
			for (const element of node.name.elements) {
				const name = (element.propertyName ?? element.name).getText(source);
				let initializer = element.initializer;
				if (
					initializer &&
					ts.isCallExpression(initializer) &&
					initializer.expression.getText(source) === '$bindable'
				) {
					bindable.add(name);
					initializer = initializer.arguments[0];
				}
				if (initializer) defaults.set(name, initializer.getText(source));
			}
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return { defaults, bindable };
}

/** The `--ui-*` tokens `file` and the files it imports from `lib` read, sorted. */
export function tokensUsed(file: string, lib: string, seen = new Set<string>()): string[] {
	seen.add(file);
	const code = readFileSync(file, 'utf8');
	const tokens = new Set([...code.matchAll(/var\((--ui-[\w-]+)/g)].map((match) => match[1]));
	for (const specifier of importSpecifiers(code)) {
		if (!specifier.startsWith('.')) continue;
		const resolved = path.resolve(path.dirname(file), specifier);
		const imported = existsSync(resolved) ? resolved : resolved.replace(/\.js$/, '.ts');
		if (seen.has(imported) || !isLibFile(imported, lib) || !existsSync(imported)) continue;
		for (const token of tokensUsed(imported, lib, seen)) tokens.add(token);
	}
	return [...tokens].sort();
}

/** `HTMLInputAttributes` → `input`, `HTMLAttributes<HTMLDivElement>` → `div`. */
function elementName(attributesType: string): string {
	const match =
		/^HTMLAttributes<HTML(\w+)Element>$/.exec(attributesType) ??
		/^HTML(\w+)Attributes$/.exec(attributesType);
	if (!match) throw new Error(`Can't tell which element ${attributesType} is for`);
	return match[1].toLowerCase();
}

function isLibFile(file: string, lib: string): boolean {
	return !path.relative(lib, file).startsWith('..');
}

/** The type of a prop as written, spelling out a callback alias of the library's, such as `ComboboxFilter`. */
function propType(property: ts.Symbol, checker: ts.TypeChecker, lib: string): string {
	const declaration = property.valueDeclaration;
	if (!declaration || !ts.isPropertySignature(declaration) || !declaration.type) {
		return checker.typeToString(checker.getTypeOfSymbol(property), undefined, flags);
	}
	const written = declaration.type.getText();
	const alias = checker.getTypeAtLocation(declaration.type).aliasSymbol;
	const [signature] = checker
		.getNonNullableType(checker.getTypeOfSymbol(property))
		.getCallSignatures();
	const ownAlias = alias?.declarations?.some((d) => isLibFile(d.getSourceFile().fileName, lib));
	if (!signature || !ownAlias) return written;
	return checker.signatureToString(
		signature,
		undefined,
		ts.TypeFormatFlags.WriteArrowStyleSignature | flags
	);
}

function readComponent(
	name: string,
	propsSymbol: ts.Symbol,
	svelteFile: string,
	checker: ts.TypeChecker,
	lib: string
): ApiComponent {
	const propsType = checker.getDeclaredTypeOfSymbol(propsSymbol);
	const { defaults, bindable } = readDefaults(instanceScript(readFileSync(svelteFile, 'utf8')));

	const props: ApiProp[] = checker
		.getPropertiesOfType(propsType)
		.filter((property) =>
			property.declarations?.some((d) => isLibFile(d.getSourceFile().fileName, lib))
		)
		.map((property) => ({
			name: property.name,
			type: propType(property, checker, lib),
			default: defaults.get(property.name),
			bindable: bindable.has(property.name),
			required: !(property.flags & ts.SymbolFlags.Optional),
			doc: docOf(property, checker)
		}));

	const declaration = propsSymbol.declarations?.find(ts.isInterfaceDeclaration);
	const omit = declaration?.heritageClauses
		?.flatMap((clause) => clause.types)
		.find((type) => type.expression.getText() === 'Omit');
	const tokens = tokensUsed(svelteFile, lib);
	if (!omit?.typeArguments) return { name, propsType: propsSymbol.name, props, tokens };

	const [attributes] = omit.typeArguments;
	const own = new Set(checker.getPropertiesOfType(propsType).map((property) => property.name));
	const except = checker
		.getPropertiesOfType(checker.getTypeFromTypeNode(attributes))
		.map((property) => property.name)
		// `children` is Svelte's content snippet and `bind:` names are directives, not attributes.
		.filter(
			(attribute) =>
				!own.has(attribute) && attribute !== 'children' && !attribute.startsWith('bind:')
		)
		.sort();
	return {
		name,
		propsType: propsSymbol.name,
		props,
		inherited: { element: elementName(attributes.getText()), except },
		tokens
	};
}

/**
 * The members an interface inherits from bases the library doesn't export, which a reader couldn't
 * look up, followed by its own, along with the bases it keeps naming.
 */
function membersShown(
	declaration: ts.InterfaceDeclaration,
	checker: ts.TypeChecker,
	exportedNames: ReadonlySet<string>
): { members: ts.TypeElement[]; bases: ts.ExpressionWithTypeArguments[] } {
	const members: ts.TypeElement[] = [];
	const bases: ts.ExpressionWithTypeArguments[] = [];
	for (const base of declaration.heritageClauses?.flatMap((clause) => clause.types) ?? []) {
		const name = base.expression.getText();
		const symbol = checker.getSymbolAtLocation(base.expression);
		const resolved =
			symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
		const hidden = resolved?.declarations?.find(ts.isInterfaceDeclaration);
		if (exportedNames.has(name) || !hidden) {
			bases.push(base);
			continue;
		}
		const inherited = membersShown(hidden, checker, exportedNames);
		members.push(...inherited.members);
		bases.push(...inherited.bases);
	}
	members.push(...declaration.members);
	return { members, bases };
}

function readExport(
	symbol: ts.Symbol,
	checker: ts.TypeChecker,
	exportedNames: ReadonlySet<string>
): ApiExport {
	const doc = docOf(symbol, checker);
	if (symbol.flags & ts.SymbolFlags.TypeAlias) {
		const type = checker.getDeclaredTypeOfSymbol(symbol);
		return {
			name: symbol.name,
			signature: `type ${symbol.name} = ${checker.typeToString(type, undefined, flags)};`,
			doc
		};
	}
	if (symbol.flags & ts.SymbolFlags.Interface) {
		const declaration = symbol.declarations!.find(ts.isInterfaceDeclaration)!;
		const { members, bases } = membersShown(declaration, checker, exportedNames);
		if (members.length !== declaration.members.length) {
			const heritage = bases.length
				? ` extends ${bases.map((base) => base.getText()).join(', ')}`
				: '';
			const body = members.map((member) => `    ${member.getText()}`).join('\n');
			return {
				name: symbol.name,
				signature: `interface ${symbol.name}${heritage} {\n${body}\n}`,
				doc
			};
		}
		const printer = ts.createPrinter({ removeComments: true });
		const printed = printer.printNode(
			ts.EmitHint.Unspecified,
			ts.factory.updateInterfaceDeclaration(
				declaration,
				undefined,
				declaration.name,
				declaration.typeParameters,
				declaration.heritageClauses,
				declaration.members
			),
			declaration.getSourceFile()
		);
		return { name: symbol.name, signature: printed, doc };
	}
	const type = checker.getTypeOfSymbol(symbol);
	const [signature] = type.getCallSignatures();
	return {
		name: symbol.name,
		signature: signature
			? `function ${symbol.name}${checker.signatureToString(signature, undefined, flags)};`
			: `const ${symbol.name}: ${checker.typeToString(type, undefined, flags)};`,
		doc
	};
}

/**
 * The API of every component folder `index` exports from, by folder name: each component with the
 * props of its `<Name>Props` interface, and every other export of the folder's modules.
 */
export function readApi(index: string): Record<string, ApiModule> {
	const lib = path.dirname(index);
	const program = ts.createProgram([index], compilerOptions);
	const checker = program.getTypeChecker();
	const source = program.getSourceFile(index);
	if (!source) throw new Error(`Can't read ${index}`);

	const api: Record<string, ApiModule> = {};
	const components: { name: string; folder: string; file: string }[] = [];
	const exported = new Map<string, { folder: string; symbol: ts.Symbol }>();

	for (const statement of source.statements) {
		if (
			!ts.isExportDeclaration(statement) ||
			!statement.moduleSpecifier ||
			!ts.isStringLiteral(statement.moduleSpecifier) ||
			!statement.exportClause ||
			!ts.isNamedExports(statement.exportClause)
		) {
			continue;
		}
		const specifier = statement.moduleSpecifier.text;
		const folder = specifier.split('/')[1];
		api[folder] ??= { components: [], exports: [] };
		for (const element of statement.exportClause.elements) {
			const name = element.name.text;
			if (specifier.endsWith('.svelte')) {
				components.push({ name, folder, file: path.join(lib, specifier) });
				continue;
			}
			const symbol = checker.getAliasedSymbol(checker.getSymbolAtLocation(element.name)!);
			exported.set(name, { folder, symbol });
		}
	}

	for (const { name, folder, file } of components) {
		const props = exported.get(`${name}Props`);
		if (!props) throw new Error(`${name} has no exported ${name}Props`);
		api[folder].components.push(readComponent(name, props.symbol, file, checker, lib));
		exported.delete(`${name}Props`);
	}
	const exportedNames = new Set(exported.keys());
	for (const [, { folder, symbol }] of exported) {
		api[folder].exports.push(readExport(symbol, checker, exportedNames));
	}
	return api;
}

const libIndex = path.join(import.meta.dirname, '../../lib/index.ts');

/** Serves `virtual:docs/api`: {@link readApi} of `src/lib/index.ts`, regenerated on any change. */
export function docsApi(index = libIndex) {
	const lib = path.dirname(index);
	return virtualModule('docs-api', {
		id: 'virtual:docs/api',
		// Tokens come from the CSS a component imports, too.
		dependsOn: (file) => isLibFile(path.resolve(file), lib) && /\.(ts|svelte|css)$/.test(file),
		load: () => `export default ${JSON.stringify(readApi(index))};`
	});
}
