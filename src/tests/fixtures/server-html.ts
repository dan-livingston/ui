import { expect } from 'vitest';
import { attributeText, walkSvelte, type SvelteNode } from './svelte-ast.js';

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

/** The text inside a fragment, through nested elements but not their attribute values. */
function textOf(fragment: unknown): string {
	const { nodes = [] } = fragment as { nodes?: SvelteNode[] };
	return nodes
		.map((node) => {
			if (node.type === 'Text') return String(node.data);
			return 'fragment' in node ? textOf(node.fragment) : '';
		})
		.join('');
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

/** The IDs the elements carry, in document order. */
export const elementIds = (elements: ServerElement[]) =>
	elements.flatMap(({ attributes }) => (typeof attributes.id === 'string' ? [attributes.id] : []));

/** The text of each element, trimmed, in document order. */
export const texts = (elements: ServerElement[]) => elements.map(({ text }) => text.trim());

/** The `aria-label`s the elements carry, in document order. */
export const ariaLabels = (elements: ServerElement[]) =>
	elements.map(({ attributes }) => attributes['aria-label']);

/** Whether an element has the attribute `name` set to `value`. */
export const has = (name: string, value: string) => (element: ServerElement) =>
	element.attributes[name] === value;

/** Whether an element has the attribute `name`, whatever its value. */
export const hasAttribute = (name: string) => (element: ServerElement) =>
	name in element.attributes;

/** Whether an element is a `name` element. */
export const isTag = (name: string) => (element: ServerElement) => element.name === name;

/** The text of each body row's first cell, row header or not, in a table of `columnCount` columns. */
export const firstCellsOf = (elements: ServerElement[], columnCount: number) =>
	texts(elements.filter((element) => isTag('td')(element) || has('scope', 'row')(element))).filter(
		(_, index) => index % columnCount === 0
	);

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

/** The one hidden input among `elements`, through which a form control submits its value. */
export const hiddenIn = (elements: ServerElement[]) => one(elements, has('type', 'hidden'));

/** Whether `element` is a hidden input that submits under a name, as a form control's value does. */
export const isSubmittedInput = (element: ServerElement) =>
	has('type', 'hidden')(element) && 'name' in element.attributes;

/**
 * Whether `element` is a hidden input with no name, which submits nothing and carries `form` for a
 * control's reset listener.
 */
export const isResetAnchor = (element: ServerElement) =>
	has('type', 'hidden')(element) && !('name' in element.attributes);

/** The one element in `elements` with the ID `id`, such as an `aria-labelledby` names. */
export const byId = (elements: ServerElement[], id: string | true | undefined) =>
	one(elements, has('id', String(id)));
