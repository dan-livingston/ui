import { describe, expect, it } from 'vitest';
import {
	pathTo,
	tabStopIndex,
	togglable,
	toggledExpanded,
	treeViewChange,
	visibleNodes,
	type VisibleNode
} from '#lib/tree-view/tree-view.js';
import { files } from '../fixtures/files.js';

const labels = (visible: VisibleNode[]) => visible.map(({ node }) => node.label);
const indexIn = (visible: VisibleNode[], label: string) =>
	visible.findIndex(({ node }) => node.label === label);

const allOpen = ['documents', 'reports'];
/** The visible nodes with Documents and Reports expanded. */
const open = visibleNodes(files, allOpen);
const indexOf = (label: string) => indexIn(open, label);

function change(from: string, key: string, expanded = allOpen, direction = 'ltr') {
	const visible = visibleNodes(files, expanded);
	return treeViewChange(visible, indexIn(visible, from), key, expanded, direction);
}

describe('visibleNodes', () => {
	it('lists only the root nodes while nothing is expanded', () => {
		expect(labels(visibleNodes(files, []))).toEqual(['Documents', 'Music', 'Photos', 'README.md']);
	});

	it('lists the children of expanded parents under them, with their depth and parent', () => {
		expect(open.map(({ node, depth, parent }) => [node.label, depth, parent])).toEqual([
			['Documents', 0, -1],
			['Reports', 1, 0],
			['Q1.pdf', 2, 1],
			['Q2.pdf', 2, 1],
			['Notes.txt', 1, 0],
			['Music', 0, -1],
			['Photos', 0, -1],
			['README.md', 0, -1]
		]);
	});

	it('hides the children of an expanded node under a collapsed one', () => {
		expect(labels(visibleNodes(files, ['reports']))).toEqual([
			'Documents',
			'Music',
			'Photos',
			'README.md'
		]);
	});

	it('shows the children of an expanded disabled parent', () => {
		expect(labels(visibleNodes(files, ['music']))).toContain('Album');
	});
});

describe('togglable', () => {
	it('is true only for an enabled parent, empty or not', () => {
		expect(files.map(togglable)).toEqual([true, false, true, false]);
	});
});

describe('toggledExpanded', () => {
	it('collapses an expanded node and expands a collapsed one', () => {
		expect(toggledExpanded(['documents', 'reports'], files[0])).toEqual(['reports']);
		expect(toggledExpanded(['reports'], files[0])).toEqual(['reports', 'documents']);
	});
});

describe('pathTo', () => {
	it('lists the values from a root down to the node', () => {
		expect(pathTo(files, 'q2')).toEqual(['documents', 'reports', 'q2']);
		expect(pathTo(files, 'readme')).toEqual(['readme']);
	});

	it('is empty for a value no node has', () => {
		expect(pathTo(files, 'missing')).toEqual([]);
	});
});

describe('tabStopIndex', () => {
	it('is the visible node the value names', () => {
		expect(tabStopIndex(files, open, 'q2')).toBe(indexOf('Q2.pdf'));
	});

	it('is the nearest visible ancestor of a node hidden in a collapsed parent', () => {
		expect(tabStopIndex(files, visibleNodes(files, ['documents']), 'q2')).toBe(1);
		expect(tabStopIndex(files, visibleNodes(files, []), 'q2')).toBe(0);
		expect(tabStopIndex(files, visibleNodes(files, []), 'album')).toBe(1);
	});

	it('is the first node without a value, or with one no node has', () => {
		expect(tabStopIndex(files, open, undefined)).toBe(0);
		expect(tabStopIndex(files, open, 'missing')).toBe(0);
	});

	it('is -1 in an empty tree', () => {
		expect(tabStopIndex([], [], undefined)).toBe(-1);
	});
});

describe('treeViewChange', () => {
	it.each([
		['Documents', 'ArrowDown', 'Reports'],
		['Q2.pdf', 'ArrowDown', 'Notes.txt'],
		['README.md', 'ArrowDown', 'README.md'],
		['Notes.txt', 'ArrowUp', 'Q2.pdf'],
		['Documents', 'ArrowUp', 'Documents'],
		['Q1.pdf', 'Home', 'Documents'],
		['Q1.pdf', 'End', 'README.md']
	])('from %s, %s focuses %s without wrapping', (from, key, to) => {
		expect(change(from, key)).toEqual({ focus: indexOf(to) });
	});

	it('expands a collapsed parent with Right, keeping focus on it', () => {
		expect(change('Reports', 'ArrowRight', ['documents'])).toEqual({
			expanded: ['documents', 'reports']
		});
	});

	it('moves into an expanded parent with Right', () => {
		expect(change('Reports', 'ArrowRight')).toEqual({ focus: indexOf('Q1.pdf') });
	});

	it.each([
		['an end node', 'Q1.pdf', allOpen],
		['an expanded parent with no children', 'Photos', [...allOpen, 'photos']],
		['a disabled collapsed parent', 'Music', allOpen]
	])('does nothing with Right on %s', (_, from, expanded) => {
		expect(change(from, 'ArrowRight', expanded)).toEqual({});
	});

	it('moves into a disabled parent that is expanded with Right', () => {
		const expanded = [...allOpen, 'music'];
		const visible = visibleNodes(files, expanded);
		const music = visible.findIndex(({ node }) => node.value === 'music');

		expect(treeViewChange(visible, music, 'ArrowRight', expanded, 'ltr')).toEqual({
			focus: music + 1
		});
	});

	it('collapses an expanded parent with Left, keeping focus on it', () => {
		expect(change('Reports', 'ArrowLeft')).toEqual({ expanded: ['documents'] });
	});

	it.each([
		['an end node', 'Q2.pdf', 'Reports'],
		['a collapsed parent', 'Reports', 'Documents']
	])('moves from %s to its parent with Left', (_, from, to) => {
		const expanded = from === 'Reports' ? ['documents'] : allOpen;
		const visible = visibleNodes(files, expanded);

		expect(treeViewChange(visible, indexIn(visible, from), 'ArrowLeft', expanded, 'ltr')).toEqual({
			focus: indexIn(visible, to)
		});
	});

	it('moves from a disabled expanded parent to its parent with Left, as it cannot collapse', () => {
		const nested = [{ value: 'a', label: 'A', children: [{ ...files[1] }] }];
		const visible = visibleNodes(nested, ['a', 'music']);

		expect(treeViewChange(visible, 1, 'ArrowLeft', ['a', 'music'], 'ltr')).toEqual({ focus: 0 });
	});

	it('does nothing with Left on a collapsed root node', () => {
		expect(change('README.md', 'ArrowLeft')).toEqual({});
	});

	it('swaps Left and Right in right-to-left text', () => {
		expect(change('Reports', 'ArrowLeft', allOpen, 'rtl')).toEqual({ focus: indexOf('Q1.pdf') });
		expect(change('Reports', 'ArrowRight', allOpen, 'rtl')).toEqual({
			expanded: ['documents']
		});
	});

	it('toggles a parent with Enter', () => {
		expect(change('Reports', 'Enter')).toEqual({ expanded: ['documents'] });
		expect(change('Reports', 'Enter', ['documents'])).toEqual({
			expanded: ['documents', 'reports']
		});
	});

	it.each([
		['an end node', 'Notes.txt'],
		['a disabled parent', 'Music']
	])('leaves Enter on %s to the browser', (_, from) => {
		expect(change(from, 'Enter')).toBeUndefined();
	});

	it('expands every enabled parent beside the node with *', () => {
		expect(change('README.md', '*', ['reports'])).toEqual({
			expanded: ['reports', 'documents', 'photos']
		});
		expect(change('Notes.txt', '*', ['documents'])).toEqual({
			expanded: ['documents', 'reports']
		});
	});

	it('does nothing with * when every parent beside the node is expanded', () => {
		expect(change('Music', '*', [...allOpen, 'photos'])).toEqual({});
	});

	it('leaves other keys to the browser', () => {
		expect(change('Documents', 'Tab')).toBeUndefined();
		expect(change('Documents', 'PageDown')).toBeUndefined();
	});
});
