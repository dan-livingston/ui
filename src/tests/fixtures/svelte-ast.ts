import { parse } from 'svelte/compiler';

/** A node of a component's modern AST, from its markup or scripts. */
export interface SvelteNode {
	type: string;
	[field: string]: unknown;
}

/** Calls `visit` for every node in `source`'s module script, instance script and markup. */
export function walkSvelte(source: string, visit: (node: SvelteNode) => void): void {
	const ast = parse(source, { modern: true });
	const walk = (value: unknown): void => {
		if (typeof value !== 'object' || value === null) return;
		if ('type' in value && typeof value.type === 'string') visit(value as SvelteNode);
		Object.values(value).forEach(walk);
	};
	walk([ast.module, ast.instance, ast.fragment]);
}
