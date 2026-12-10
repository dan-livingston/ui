import { expect } from 'vitest';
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

/** Whether an element has the attribute `name` set to `value`. */
export const has = (name: string, value: string) => (element: ServerElement) =>
	element.attributes[name] === value;

/** Whether an element has the attribute `name`, whatever its value. */
export const hasAttribute = (name: string) => (element: ServerElement) =>
	name in element.attributes;

/** Whether an element is a `name` element. */
export const isTag = (name: string) => (element: ServerElement) => element.name === name;

/** Whether an element's `class` lists `name`. */
export const hasClass = (name: string) => (element: ServerElement) =>
	String(element.attributes.class).split(' ').includes(name);

/** The one element in `elements` that matches `predicate`, failing the test unless exactly one does. */
export function one(
	elements: ServerElement[],
	predicate: (element: ServerElement) => boolean
): ServerElement {
	const found = elements.filter(predicate);
	expect(found).toHaveLength(1);
	return found[0];
}

/** The text of the panels among `panels` that render without `hidden`, in order. */
export const shownPanels = (panels: ServerElement[]) =>
	panels.filter((panel) => !hasAttribute('hidden')(panel)).map(({ text }) => text.trim());
