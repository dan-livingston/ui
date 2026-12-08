import { parse } from 'svelte/compiler';

/** A node of a component's modern AST, from its markup or scripts. */
export interface SvelteNode {
	type: string;
	[field: string]: unknown;
}

/** Calls `visit` for every node in `tree`, an AST or any part of one. */
export function walkNodes(tree: unknown, visit: (node: SvelteNode) => void): void {
	if (typeof tree !== 'object' || tree === null) return;
	if ('type' in tree && typeof tree.type === 'string') visit(tree as SvelteNode);
	Object.values(tree).forEach((value) => walkNodes(value, visit));
}

/** Calls `visit` for every node in `source`'s module script, instance script and markup. */
export function walkSvelte(source: string, visit: (node: SvelteNode) => void): void {
	const ast = parse(source, { modern: true });
	walkNodes([ast.module, ast.instance, ast.fragment], visit);
}

/** The static text of an attribute's value: its `Text` parts joined, `''` for a bare attribute. */
export function attributeText(value: unknown): string {
	if (!Array.isArray(value)) return '';
	return value
		.map((part: { type: string; data?: string }) => (part.type === 'Text' ? part.data : ''))
		.join('');
}
