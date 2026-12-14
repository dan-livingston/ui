import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TreeViewFixture from '../fixtures/TreeViewFixture.svelte';
import { files } from '../fixtures/files.js';
import {
	elementIds,
	has,
	hasClass,
	isTag,
	one,
	serverElements,
	texts
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof TreeViewFixture>> = {}) {
	const { body } = render(TreeViewFixture, { props: { label: 'Files', nodes: files, ...props } });
	const elements = serverElements(body);
	const items = () => elements.filter(has('role', 'treeitem'));
	const item = (label: string) => one(items(), (candidate) => texts([candidate])[0] === label);

	return {
		elements,
		tree: () => one(elements, has('role', 'tree')),
		items,
		labels: () => texts(items()),
		item
	};
}

describe('TreeView on the server', () => {
	it('renders a named tree of its root nodes, marking parents collapsed', () => {
		const { tree, labels, item, elements } = renderOnServer();

		expect(tree().name).toBe('ul');
		expect(tree().attributes['aria-label']).toBe('Files');
		expect(labels()).toEqual(['Documents', 'Music', 'Photos', 'README.md']);
		expect(item('Documents').attributes['aria-expanded']).toBe('false');
		expect(item('Photos').attributes['aria-expanded']).toBe('false');
		expect(item('README.md').attributes).not.toHaveProperty('aria-expanded');
		expect(elements.filter(has('role', 'group'))).toEqual([]);
	});

	it('renders the children of expanded parents in groups they own, and no group for none', () => {
		const { labels, item, elements } = renderOnServer({
			expanded: ['documents', 'reports', 'photos']
		});

		expect(labels()).toEqual([
			'Documents',
			'Reports',
			'Q1.pdf',
			'Q2.pdf',
			'Notes.txt',
			'Music',
			'Photos',
			'README.md'
		]);
		expect(item('Documents').attributes['aria-expanded']).toBe('true');
		const groups = elements.filter(has('role', 'group'));
		expect(groups.map(({ attributes }) => attributes.id)).toEqual([
			item('Documents').attributes['aria-owns'],
			item('Reports').attributes['aria-owns']
		]);
		expect(item('Notes.txt').attributes).not.toHaveProperty('aria-owns');
		expect(item('Photos').attributes['aria-expanded']).toBe('true');
		expect(item('Photos').attributes).not.toHaveProperty('aria-owns');
	});

	it('states each node’s level, and its position among its siblings', () => {
		const { item } = renderOnServer({ expanded: ['documents', 'reports'] });

		expect(item('Reports').attributes).toMatchObject({
			'aria-level': '2',
			'aria-posinset': '1',
			'aria-setsize': '2'
		});
		expect(item('Q2.pdf').attributes).toMatchObject({
			'aria-level': '3',
			'aria-posinset': '2',
			'aria-setsize': '2'
		});
	});

	it('marks only the selected node, and puts it alone in the tab order', () => {
		const { items, item } = renderOnServer({ value: 'readme' });

		expect(items().filter(has('aria-selected', 'true'))).toEqual([item('README.md')]);
		expect(items().filter(has('aria-selected', 'false'))).toEqual([
			item('Documents'),
			item('Photos')
		]);
		expect(item('Music').attributes).not.toHaveProperty('aria-selected');
		expect(items().filter(has('tabindex', '0'))).toEqual([item('README.md')]);
		expect(items().filter(has('tabindex', '-1'))).toHaveLength(3);
	});

	it('puts the first node in the tab order without a value', () => {
		const { items, item } = renderOnServer();

		expect(items().filter(has('tabindex', '0'))).toEqual([item('Documents')]);
	});

	it('puts the nearest shown ancestor of a hidden selected node in the tab order', () => {
		const { items, item } = renderOnServer({ value: 'q1', expanded: ['documents'] });

		expect(items().filter(has('tabindex', '0'))).toEqual([item('Reports')]);
		expect(items().filter(has('aria-selected', 'true'))).toEqual([]);
	});

	it('keeps a disabled node the value names marked as selected', () => {
		const { item } = renderOnServer({ value: 'music' });

		expect(item('Music').attributes['aria-selected']).toBe('true');
	});

	it('marks disabled nodes', () => {
		const { items, item } = renderOnServer();

		expect(items().filter(has('aria-disabled', 'true'))).toEqual([item('Music')]);
	});

	it('renders nodes through the node snippet', () => {
		const { elements } = renderOnServer({ withNode: true });

		expect(texts(elements.filter(isTag('strong')))).toEqual([
			'Documents',
			'Music',
			'Photos',
			'README.md'
		]);
	});

	it('names the tree by a visible label through aria-labelledby', () => {
		const { tree } = renderOnServer({ label: undefined, 'aria-labelledby': 'files-heading' });

		expect(tree().attributes['aria-labelledby']).toBe('files-heading');
		expect(tree().attributes).not.toHaveProperty('aria-label');
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, expanded: ['documents', 'reports'] });

		expect(elements.filter(has('role', 'tree'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids).toHaveLength(2 * 2);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes, class and style on the tree', () => {
		const { tree } = renderOnServer({
			id: 'file-tree',
			'data-test': 'files',
			class: 'wide',
			style: 'color: red'
		});

		expect(tree().attributes).toMatchObject({ id: 'file-tree', 'data-test': 'files' });
		expect(hasClass('tree-view')(tree())).toBe(true);
		expect(hasClass('wide')(tree())).toBe(true);
		expect(tree().attributes.style).toBe('color: red');
	});
});
