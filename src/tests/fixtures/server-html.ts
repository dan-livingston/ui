import { attributeText, walkNodes, walkSvelte } from './svelte-ast.js';

export interface ServerElement {
	name: string;
	/** Attribute values; `true` for one written without a value. */
	attributes: Record<string, string | true>;
	text: string;
}

interface AttributeNode {
	name: string;
	value: unknown;
}

function textOf(tree: unknown): string {
	let text = '';
	walkNodes(tree, (node) => {
		if (node.type === 'Text') text += String(node.data);
	});
	return text;
}

/**
 * Every element in `html`, in document order. Parses with the Svelte compiler, which needs no
 * DOM, so the HTML must not contain `{` (true of the fixtures' output).
 */
export function serverElements(html: string): ServerElement[] {
	const elements: ServerElement[] = [];
	walkSvelte(html, (node) => {
		if (node.type !== 'RegularElement') return;
		const attributes: ServerElement['attributes'] = Object.fromEntries(
			(node.attributes as AttributeNode[]).map(({ name, value }): [string, string | true] => [
				name,
				value === true ? true : attributeText(value)
			])
		);
		elements.push({ name: node.name as string, attributes, text: textOf(node.fragment) });
	});
	return elements;
}
