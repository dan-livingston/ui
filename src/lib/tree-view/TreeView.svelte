<!--
	A hierarchy of nodes whose parents expand and collapse, following the WAI-ARIA tree view
	pattern with single selection: https://www.w3.org/WAI/ARIA/apg/patterns/treeview/

	Focus moves between the nodes with a roving tabindex, and selection follows it, as in a file
	browser's folder tree. Disabled nodes take focus, as the APG's general guidance prefers, so the
	tree keeps its shape under the keyboard, but can't be selected or toggled. The children of a
	collapsed parent aren't rendered, so the tree holds only the nodes it shows.

	Each node states its level, set size and position, which browsers would otherwise have to work
	out through aria-owns, which WebKit's support for is patchy.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusLeft } from '../focus/focusable.js';
	import { labelsOf, typeaheadIndex, typeaheadQuery } from '../list-navigation/typeahead.js';
	import {
		isParent,
		tabStopIndex,
		togglable,
		toggledExpanded,
		treeViewChange,
		visibleNodes,
		type TreeViewNode,
		type TreeViewProps
	} from './tree-view.js';

	let {
		label,
		nodes,
		value = $bindable(),
		expanded = $bindable([]),
		node: nodeSnippet,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		onclick: consumerOnclick,
		onfocusin: consumerOnfocusin,
		onfocusout: consumerOnfocusout,
		...rest
	}: TreeViewProps = $props();

	const id = $props.id();

	let visible = $derived(visibleNodes(nodes, expanded));
	// The tab stop follows focus inside the tree, so Tab always leaves it, and returns to the
	// selected node once focus leaves, so Tab back in lands there.
	let focused: string | undefined = $state();
	let tabStop = $derived(visible[tabStopIndex(nodes, visible, focused ?? value)]?.node.value);

	const query = typeaheadQuery();

	const treeItems = (tree: HTMLElement) => [
		...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')
	];

	/** The index among the visible nodes of the node `target` sits in, or -1 outside any. */
	function indexOf(tree: HTMLElement, target: EventTarget | null) {
		const item = (target as Element | null)?.closest('[role="treeitem"]');
		return item ? treeItems(tree).indexOf(item as HTMLElement) : -1;
	}

	function select(node: TreeViewNode) {
		if (node.disabled || node.value === value) return;
		value = node.value;
		onchange?.(value);
	}

	function focusAt(tree: HTMLElement, index: number) {
		treeItems(tree)[index].focus();
		select(visible[index].node);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLUListElement>) {
		const tree = event.currentTarget;
		const from = indexOf(tree, event.target);
		// Modified keys belong to the browser and assistive technology.
		if (from === -1 || event.altKey || event.ctrlKey || event.metaKey) return;
		const { key } = event;

		// `*` expands parents rather than searching.
		if (query.types(event) && key !== '*') {
			event.preventDefault();
			const labels = labelsOf(visible.map(({ node }) => node));
			const to = typeaheadIndex(labels, query.type(key), from);
			if (to !== -1) focusAt(tree, to);
			return;
		}

		if (key === ' ') {
			event.preventDefault();
			select(visible[from].node);
			return;
		}

		const change = treeViewChange(visible, from, key, expanded, getComputedStyle(tree).direction);
		if (!change) return;
		event.preventDefault();
		if (change.expanded) expanded = change.expanded;
		if (change.focus !== undefined && change.focus !== from) focusAt(tree, change.focus);
	}

	function onclick(event: ElementEvent<MouseEvent, HTMLUListElement>) {
		const tree = event.currentTarget;
		const index = indexOf(tree, event.target);
		if (index === -1) return;
		// Safari on macOS and assistive technology can click without focusing.
		treeItems(tree)[index].focus();
		const { node } = visible[index];
		select(node);
		if (togglable(node)) expanded = toggledExpanded(expanded, node);
	}

	function onfocusin(event: ElementEvent<FocusEvent, HTMLUListElement>) {
		const index = indexOf(event.currentTarget, event.target);
		if (index !== -1) focused = visible[index].node.value;
	}

	function onfocusout(event: ElementEvent<FocusEvent, HTMLUListElement>) {
		if (focusLeft(event, event.currentTarget)) focused = undefined;
	}
</script>

{#snippet branch(level: TreeViewNode[], depth: number, path: string)}
	{#each level as node, index (node.value)}
		{@const groupId = `${id}-group${path}-${index}`}
		{@const open = isParent(node) && expanded.includes(node.value)}
		{@const hasGroup = open && node.children!.length > 0}
		<!--
			The node is its row alone, owning the group of its children beside it, as in the APG's
			navigation tree view, so the children's labels don't run into its own name.
		-->
		<li role="none">
			<div
				class="row"
				style:--tree-view-depth={depth}
				role="treeitem"
				aria-expanded={isParent(node) ? open : undefined}
				aria-selected={node.value === value ? 'true' : node.disabled ? undefined : 'false'}
				aria-disabled={node.disabled ? 'true' : undefined}
				aria-owns={hasGroup ? groupId : undefined}
				aria-level={depth + 1}
				aria-setsize={level.length}
				aria-posinset={index + 1}
				tabindex={node.value === tabStop ? 0 : -1}
			>
				{#if isParent(node)}
					<!-- The chevron sits inline in a line of its own, so it rests on the text's baseline. -->
					<span class="chevron-line">
						<svg class="chevron" viewBox="0 0 20 20" aria-hidden="true">
							<path d="M1.3 5.65 10 14.35l8.7-8.7" />
						</svg>
					</span>
				{:else}
					<span class="spacer"></span>
				{/if}
				<span class="content">
					{#if nodeSnippet}
						{@render nodeSnippet(node)}
					{:else}
						{node.label}
					{/if}
				</span>
			</div>
			{#if hasGroup}
				<ul id={groupId} role="group">
					{@render branch(node.children!, depth + 1, `${path}-${index}`)}
				</ul>
			{/if}
		</li>
	{/each}
{/snippet}

<ul
	{...rest}
	bind:this={ref}
	class={['tree-view', className]}
	{style}
	role="tree"
	aria-label={label}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
	onclick={composed(consumerOnclick, onclick)}
	onfocusin={composed(consumerOnfocusin, onfocusin)}
	onfocusout={composed(consumerOnfocusout, onfocusout)}
>
	{@render branch(nodes, 0, '')}
</ul>

<style>
	:where(.tree-view) {
		margin: 0;
		padding: var(--ui-space-1);
		color: var(--ui-color-fg);
		font: inherit;
		list-style: none;
	}

	:where([role='group']) {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:where(.row) {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		padding-block: var(--ui-space-1);
		padding-inline-start: calc(
			var(--ui-space-1) + var(--tree-view-depth) * (1cap + var(--ui-space-1))
		);
		padding-inline-end: var(--ui-space-2);
		border-radius: var(--ui-radius-sm);
		cursor: pointer;
	}

	:where(.row:not([aria-disabled='true']):hover) {
		background: color-mix(in oklch, var(--ui-color-accent) 10%, transparent);
	}

	:where(.row[aria-selected='true']) {
		background: color-mix(in oklch, var(--ui-color-accent) 15%, transparent);

		@media (forced-colors: active) {
			background: SelectedItem;
			color: SelectedItemText;
		}
	}

	:where(.row:focus-visible) {
		outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
		outline-offset: calc(-1 * var(--ui-focus-ring-width));
	}

	:where(.row[aria-disabled='true']) {
		opacity: var(--ui-opacity-disabled);
		cursor: not-allowed;
	}

	:where(.chevron-line) {
		flex: none;
	}

	/* A leaf keeps a chevron's room, so its text lines up with its siblings'. */
	:where(.spacer) {
		flex: none;
		inline-size: 1cap;
	}

	/*
		The chevron's ink spans its viewBox's width, 20 units to the text's cap height, centred on the
		cap height, so turning it keeps it centred there, and its 2.6-unit stroke stays near a regular
		stem's, as MenuButton's chevron does. The box stays square for both turns, so a collapsed
		parent's chevron, turned to point along the line, leaves blank room either side of its ink.
	*/
	:where(.chevron) {
		inline-size: 1cap;
		block-size: 1cap;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		rotate: -90deg;

		@media (prefers-reduced-motion: no-preference) {
			transition: rotate 150ms ease-out;
		}

		&:where(:dir(rtl)) {
			rotate: 90deg;
		}
	}

	:where([aria-expanded='true'] > .chevron-line > .chevron) {
		rotate: 0deg;
	}

	:where(.content) {
		min-inline-size: 0;
	}
</style>
