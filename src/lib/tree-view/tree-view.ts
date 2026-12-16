import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import {
	arrowSteps,
	enabledItems,
	navigatedIndex,
	type LabelledItem
} from '../list-navigation/list-navigation.js';

export interface TreeViewNode extends LabelledItem {
	/** The node's children. A node with `children`, even none, is a parent the user can expand. */
	children?: TreeViewNode[];
}

/** A node the tree shows, because every node above it is expanded. */
export interface VisibleNode {
	node: TreeViewNode;
	/** How many nodes sit above it: 0 for a root node. */
	depth: number;
	/** The index of its parent among the visible nodes, or -1 for a root node. */
	parent: number;
}

export const isParent = (node: TreeViewNode) => node.children !== undefined;

/** Whether the user can expand and collapse `node`: an enabled parent. */
export const togglable = (node: TreeViewNode) => isParent(node) && !node.disabled;

/** `expanded` with `node` collapsed if it's there, and expanded otherwise. */
export const toggledExpanded = (expanded: readonly string[], node: TreeViewNode): string[] =>
	expanded.includes(node.value)
		? expanded.filter((value) => value !== node.value)
		: [...expanded, node.value];

/** The nodes the tree shows, in order from top to bottom, given the values of expanded nodes. */
export function visibleNodes(
	nodes: readonly TreeViewNode[],
	expanded: readonly string[]
): VisibleNode[] {
	const visible: VisibleNode[] = [];
	const add = (level: readonly TreeViewNode[], depth: number, parent: number) => {
		for (const node of level) {
			const index = visible.push({ node, depth, parent }) - 1;
			if (node.children && expanded.includes(node.value)) add(node.children, depth + 1, index);
		}
	};
	add(nodes, 0, -1);
	return visible;
}

/** The values of the nodes from a root down to the one `value` names, or none when none does. */
export function pathTo(nodes: readonly TreeViewNode[], value: string): string[] {
	for (const node of nodes) {
		if (node.value === value) return [value];
		const below = pathTo(node.children ?? [], value);
		if (below.length > 0) return [node.value, ...below];
	}
	return [];
}

/**
 * The index of the visible node that takes the tree's tab stop: the one `value` names, or the
 * nearest of its ancestors the tree shows while it's hidden in a collapsed parent, or else the
 * first node. -1 when the tree is empty.
 */
export function tabStopIndex(
	nodes: readonly TreeViewNode[],
	visible: readonly VisibleNode[],
	value: string | undefined
): number {
	const path = value === undefined ? [] : pathTo(nodes, value);
	for (const step of path.toReversed()) {
		const index = visible.findIndex(({ node }) => node.value === step);
		if (index !== -1) return index;
	}
	return visible.length > 0 ? 0 : -1;
}

/** What a key does to the tree: the node it focuses, and the expanded values it leaves. */
export interface TreeViewChange {
	focus?: number;
	expanded?: string[];
}

/**
 * What `key` does from the visible node at `from`, following the APG tree view pattern: the
 * vertical arrows, Home and End move through the visible nodes without wrapping, the arrow toward
 * the end of the line expands a parent or moves into it, the arrow toward the start collapses a
 * parent or moves to the node's own parent, Enter toggles a parent, and `*` expands every parent
 * beside the node. A disabled parent neither expands nor collapses. `direction`, a computed
 * `direction`, swaps the horizontal arrows in right-to-left text. Undefined for a key the tree
 * leaves to the browser; a change with neither field for one it handles without effect, such as
 * Down on the last node.
 */
export function treeViewChange(
	visible: readonly VisibleNode[],
	from: number,
	key: string,
	expanded: readonly string[],
	direction: string
): TreeViewChange | undefined {
	// Every visible node counts as enabled: disabled nodes take focus too, as the APG's general
	// guidance prefers.
	const focus = navigatedIndex(enabledItems(visible.length), from, key, arrowSteps('vertical'), {
		wrap: false
	});
	if (focus !== undefined) return { focus };

	const { node, parent } = visible[from];
	const toggles = togglable(node);
	const open = expanded.includes(node.value);
	const inward = arrowSteps('horizontal', direction).get(key);

	if (inward === 1) {
		if (toggles && !open) return { expanded: toggledExpanded(expanded, node) };
		// While a node is open, its first child is the next visible node.
		if (open && visible[from + 1]?.parent === from) return { focus: from + 1 };
		return {};
	}
	if (inward === -1) {
		if (toggles && open) return { expanded: toggledExpanded(expanded, node) };
		return parent === -1 ? {} : { focus: parent };
	}

	switch (key) {
		case 'Enter':
			return toggles ? { expanded: toggledExpanded(expanded, node) } : undefined;
		case '*': {
			const closed = visible
				.filter((sibling) => sibling.parent === parent)
				.map((sibling) => sibling.node)
				.filter(togglable)
				.map((sibling) => sibling.value)
				.filter((value) => !expanded.includes(value));
			return closed.length > 0 ? { expanded: [...expanded, ...closed] } : {};
		}
		default:
			return undefined;
	}
}

/** Attributes TreeView sets on its tree itself; consumers can't override them. */
type OwnedTreeAttribute = 'role' | 'aria-label' | 'children' | `bind:${string}`;

interface TreeViewOwnProps {
	/**
	 * The tree's accessible name. Leave it out when the tree has a visible label, and pass that
	 * label's ID as `aria-labelledby` instead.
	 */
	label?: string;
	/** Node values must be unique across the whole tree. */
	nodes: TreeViewNode[];
	/** The selected node's value. Selection follows focus as the keyboard moves through the tree. */
	value?: string;
	/** The values of the expanded parents. */
	expanded?: string[];
	/** Renders a node's content in place of its label. */
	node?: Snippet<[TreeViewNode]>;
	onchange?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLUListElement | null;
}

/** Every other attribute goes to the tree. */
export interface TreeViewProps
	extends
		TreeViewOwnProps,
		Omit<HTMLAttributes<HTMLUListElement>, OwnedTreeAttribute | keyof TreeViewOwnProps> {}
