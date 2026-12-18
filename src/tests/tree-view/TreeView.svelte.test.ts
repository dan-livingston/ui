import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { TreeView, type TreeViewProps } from '#lib';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { focusByTab, loseWindowFocus } from '../fixtures/focus.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { countries } from '../fixtures/countries.js';
import { files } from '../fixtures/files.js';
import { fontOf, fontWrapper, textSizedIconFonts } from '../fixtures/font.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { strongLabel } from '../fixtures/labelled-snippets.js';
import { capRect, rect } from '../fixtures/rect.js';
import { unscrolledPage } from '../fixtures/scroll.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';
import {
	background,
	expectAccentFocusRing,
	expectAccentHighlight,
	overrideAccent
} from '../fixtures/accent.js';

async function setup(props: Partial<ComponentProps<typeof TreeView>> = {}, target?: HTMLElement) {
	const onchange = vi.fn();
	const result = await render(TreeView, {
		target,
		props: { label: 'Files', nodes: files, onchange, ...props }
	});
	const tree = page.getByRole('tree', { name: 'Files' });
	const item = (name: string) => page.getByRole('treeitem', { name, exact: true });
	const shown = () =>
		page
			.getByRole('treeitem')
			.all()
			.map((treeitem) => treeitem.element().textContent.trim());
	return { ...result, tree, item, shown, onchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

/** The text inside the node named `name`, beside its chevron. */
const labelOf = (item: Setup['item'], name: string) =>
	item(name).getByText(name, { exact: true }).element();

/** Tabs into the tree, as a keyboard user does, and expects focus on the node named `name`. */
const focusTree = ({ item }: Setup, name: string) => focusByTab(item(name));

/**
 * Expects the node named `name`, or none, to be selected, and every other enabled node to be marked
 * unselected, leaving disabled ones unmarked as they can't be selected.
 */
async function expectSelected({ tree, item }: Setup, name: string | undefined) {
	if (name) await expect.element(item(name)).toHaveAttribute('aria-selected', 'true');
	const target = name && item(name).element();
	for (const treeitem of tree.element().querySelectorAll('[role="treeitem"]')) {
		if (treeitem === target) continue;
		const disabled = treeitem.getAttribute('aria-disabled') === 'true';
		expect(treeitem.getAttribute('aria-selected')).toBe(disabled ? null : 'false');
	}
}

describe('TreeView', () => {
	it('renders a named tree of its root nodes, with parents collapsed', async () => {
		const context = await setup();

		expect(context.shown()).toEqual(['Documents', 'Music', 'Photos', 'README.md']);
		await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'false');
		await expect.element(context.item('README.md')).not.toHaveAttribute('aria-expanded');
		await expectSelected(context, undefined);
	});

	it('keeps a disabled node the value names marked as selected', async () => {
		const context = await setup({ value: 'music' });

		await expectSelected(context, 'Music');
	});

	it('puts the children of an expanded parent in a group the parent owns', async () => {
		const { item } = await setup({ expanded: ['documents'] });

		const group = page.getByRole('group');
		await expect.element(item('Documents')).toHaveAttribute('aria-expanded', 'true');
		await expect.element(item('Documents')).toHaveAttribute('aria-owns', group.element().id);
		await expect.element(group).toContainElement(item('Reports').element());
		await expect.element(group).toContainElement(item('Notes.txt').element());
	});

	it('states each node’s level, and its position among its siblings', async () => {
		const { item } = await setup({ expanded: ['documents', 'reports'] });

		const placement = (name: string) =>
			['aria-level', 'aria-posinset', 'aria-setsize'].map((attribute) =>
				item(name).element().getAttribute(attribute)
			);
		expect(placement('Documents')).toEqual(['1', '1', '4']);
		expect(placement('Notes.txt')).toEqual(['2', '2', '2']);
		expect(placement('Q1.pdf')).toEqual(['3', '1', '2']);
		expect(placement('README.md')).toEqual(['1', '4', '4']);
		await expect
			.element(page.getByRole('treeitem', { name: 'Q2.pdf', level: 3 }))
			.toBeInTheDocument();
	});

	it('names each node by its own label alone, not its children', async () => {
		const { item } = await setup({ expanded: ['documents'] });

		await expect.element(item('Documents')).toHaveAccessibleName('Documents');
	});

	it('marks a disabled node', async () => {
		const { item } = await setup();

		await expect.element(item('Music')).toHaveAttribute('aria-disabled', 'true');
		await expect.element(item('Photos')).not.toHaveAttribute('aria-disabled');
	});

	it('marks the node the value names as selected', async () => {
		const context = await setup({ value: 'notes', expanded: ['documents'] });

		await expectSelected(context, 'Notes.txt');
	});

	describe('focus', () => {
		it('enters the tree at the first node when nothing is selected, and leaves it with Tab', async () => {
			const context = await setup({}, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));

			await focusTree(context, 'Documents');
			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('enters the tree at the selected node', async () => {
			const context = await setup({ value: 'photos' });

			await focusTree(context, 'Photos');
		});

		it('enters the tree at the nearest shown ancestor of a hidden selected node', async () => {
			const context = await setup({ value: 'q1', expanded: ['documents'] });

			await focusTree(context, 'Reports');
		});

		it('returns to the selected node with Shift+Tab after moving through the tree', async () => {
			const context = await setup({ value: 'photos' }, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));
			await focusTree(context, 'Photos');
			await userEvent.keyboard('{ArrowUp}');
			await expect.element(context.item('Music')).toHaveFocus();

			await userEvent.tab();
			await userEvent.tab({ shift: true });

			await expect.element(context.item('Photos')).toHaveFocus();
		});

		it('keeps only one node in the tab order', async () => {
			const context = await setup({ expanded: ['documents'] });
			await focusTree(context, 'Documents');

			await userEvent.keyboard('{ArrowDown}');

			const stops = context.tree.element().querySelectorAll('[tabindex="0"]');
			expect([...stops]).toEqual([context.item('Reports').element()]);
		});
	});

	describe('keyboard', () => {
		it.each([
			['ArrowDown', 'Documents', 'Reports'],
			['ArrowUp', 'README.md', 'Photos'],
			['ArrowUp', 'Music', 'Notes.txt'],
			['ArrowUp', 'Reports', 'Documents'],
			['Home', 'Photos', 'Documents'],
			['End', 'Reports', 'README.md']
		])('%s moves from %s to %s, selecting it', async (key, from, to) => {
			const value = files.flatMap((node) => [node, ...(node.children ?? [])]);
			const context = await setup({
				value: value.find(({ label }) => label === from)!.value,
				expanded: ['documents']
			});
			await focusTree(context, from);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.item(to)).toHaveFocus();
			await expectSelected(context, to);
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(
				value.find(({ label }) => label === to)!.value
			);
		});

		it.each([
			['Down', 'ArrowDown', 'README.md'],
			['Up', 'ArrowUp', 'Documents']
		])('stays put with %s at the end it points to', async (_, key, name) => {
			const context = await setup({ value: name === 'Documents' ? 'documents' : 'readme' });
			await focusTree(context, name);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.item(name)).toHaveFocus();
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('expands a collapsed parent with Right, then moves into it', async () => {
			const context = await setup();
			await focusTree(context, 'Documents');

			await userEvent.keyboard('{ArrowRight}');

			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');
			await expect.element(context.item('Documents')).toHaveFocus();
			expect(context.shown()).toContain('Reports');

			await userEvent.keyboard('{ArrowRight}');

			await expect.element(context.item('Reports')).toHaveFocus();
			await expectSelected(context, 'Reports');
		});

		it('collapses an expanded parent with Left, then moves to its parent', async () => {
			const context = await setup({ value: 'reports', expanded: ['documents', 'reports'] });
			await focusTree(context, 'Reports');

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Reports')).toHaveAttribute('aria-expanded', 'false');
			await expect.element(context.item('Reports')).toHaveFocus();
			expect(context.shown()).not.toContain('Q1.pdf');

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Documents')).toHaveFocus();
			await expectSelected(context, 'Documents');
		});

		it('moves from an end node to its parent with Left', async () => {
			const context = await setup({ value: 'q2', expanded: ['documents', 'reports'] });
			await focusTree(context, 'Q2.pdf');

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Reports')).toHaveFocus();
		});

		it('writes expanded parents back through bind:expanded', async () => {
			let bound: string[] | undefined = [];
			await render(TreeView, {
				label: 'Files',
				nodes: files,
				get expanded() {
					return bound;
				},
				set expanded(next) {
					bound = next;
				}
			});
			await focusByTab(page.getByRole('treeitem', { name: 'Documents' }));

			await userEvent.keyboard('{ArrowRight}');
			expect(bound).toEqual(['documents']);

			await userEvent.keyboard('{ArrowLeft}');
			expect(bound).toEqual([]);
		});

		it('toggles a parent with Enter', async () => {
			const context = await setup();
			await focusTree(context, 'Documents');

			await userEvent.keyboard('{Enter}');
			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');

			await userEvent.keyboard('{Enter}');
			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'false');
			await expect.element(context.item('Documents')).toHaveFocus();
		});

		it('expands every parent beside the focused node with *', async () => {
			const context = await setup({ value: 'readme' });
			await focusTree(context, 'README.md');

			await userEvent.keyboard('*');

			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');
			await expect.element(context.item('Photos')).toHaveAttribute('aria-expanded', 'true');
			await expect.element(context.item('Music')).toHaveAttribute('aria-expanded', 'false');
			await expect.element(context.item('README.md')).toHaveFocus();
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('focuses a disabled node without selecting it, and neither expands nor collapses it', async () => {
			const context = await setup({ value: 'documents' });
			await focusTree(context, 'Documents');

			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.item('Music')).toHaveFocus();
			await userEvent.keyboard('{ArrowRight}');
			await userEvent.keyboard('{Enter}');

			await expect.element(context.item('Music')).toHaveAttribute('aria-expanded', 'false');
			await expectSelected(context, 'Documents');
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('keeps the tab stop on a focused disabled node when the window loses focus', async () => {
			const context = await setup({ value: 'documents' });
			await focusTree(context, 'Documents');
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.item('Music')).toHaveFocus();

			await loseWindowFocus();

			const stops = context.tree.element().querySelectorAll('[tabindex="0"]');
			expect([...stops]).toEqual([context.item('Music').element()]);
		});

		it('selects the focused node with Space, without scrolling the page', async () => {
			const context = await setup({ value: 'documents', expanded: ['documents'] });
			const expectUnscrolled = unscrolledPage();
			await focusTree(context, 'Documents');
			await context.rerender({ value: undefined });

			await userEvent.keyboard(' ');

			await expectSelected(context, 'Documents');
			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith('documents');
			await expectUnscrolled();
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const context = await setup();
			const expectUnscrolled = unscrolledPage();
			await focusTree(context, 'Documents');

			await userEvent.keyboard('{End}');

			await expect.element(context.item('README.md')).toHaveFocus();
			await expectUnscrolled();
		});

		it.each(['Alt', 'Control', 'Meta'])(
			'leaves arrows held with %s to the browser',
			async (key) => {
				const context = await setup();
				await focusTree(context, 'Documents');
				const allowed = keyDefaultAllowed();

				await userEvent.keyboard(`{${key}>}{ArrowDown}`);
				expect(allowed()).toBe(true);
				await userEvent.keyboard(`{/${key}}`);

				await expect.element(context.item('Documents')).toHaveFocus();
				expect(context.onchange).not.toHaveBeenCalled();
			}
		);

		it('leaves Enter on an end node to the browser', async () => {
			const context = await setup({ value: 'readme' });
			await focusTree(context, 'README.md');
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('{Enter}');

			expect(allowed()).toBe(true);
		});

		describe('typeahead', () => {
			it('moves to the next shown node whose label starts with the typed character', async () => {
				const context = await setup({ expanded: ['documents', 'reports'] });
				await focusTree(context, 'Documents');

				await userEvent.keyboard('q');
				await expect.element(context.item('Q1.pdf')).toHaveFocus();
				await expectSelected(context, 'Q1.pdf');

				await userEvent.keyboard('q');
				await expect.element(context.item('Q2.pdf')).toHaveFocus();
			});

			// Under a full run's load, keys can land further apart than the pause. Space that selects
			// fails every try.
			it('matches a typed word, Space included, as one search', { retry: 2 }, async () => {
				const context = await setup({ nodes: countries });
				const expectUnscrolled = unscrolledPage();
				await focusTree(context, 'Sri Lanka');

				await commands.typeSlowly('south s', 0);

				await expect.element(context.item('South Sudan')).toHaveFocus();
				expect(context.onchange).toHaveBeenLastCalledWith('ss');
				await expectUnscrolled();
			});

			it('moves to a disabled node too, without selecting it', async () => {
				const context = await setup({ value: 'documents' });
				await focusTree(context, 'Documents');

				await userEvent.keyboard('m');

				await expect.element(context.item('Music')).toHaveFocus();
				await expectSelected(context, 'Documents');
				expect(context.onchange).not.toHaveBeenCalled();
			});

			it('skips the children of collapsed parents', async () => {
				const context = await setup();
				await focusTree(context, 'Documents');

				await userEvent.keyboard('q');

				await expect.element(context.item('Documents')).toHaveFocus();
				expect(context.onchange).not.toHaveBeenCalled();
			});
		});

		describe('in right-to-left text', () => {
			it('expands with Left and collapses with Right', async () => {
				rightToLeftPage();
				const context = await setup();
				await focusTree(context, 'Documents');

				await userEvent.keyboard('{ArrowLeft}');
				await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');

				await userEvent.keyboard('{ArrowRight}');
				await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'false');
			});

			it('follows the direction of a right-to-left subtree', async () => {
				const context = await setup({}, addToBody('<div dir="rtl"></div>') as HTMLElement);
				await focusTree(context, 'Documents');

				await userEvent.keyboard('{ArrowLeft}');

				await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');
			});

			it('indents child nodes from the right, with the chevron at the start', async () => {
				rightToLeftPage();
				const { item } = await setup({ expanded: ['documents'] });

				const parent = item('Documents').element().getBoundingClientRect();
				const child = item('Reports').element().getBoundingClientRect();
				const label = labelOf(item, 'Documents');
				const chevron = item('Documents').element().querySelector('svg')!;
				expect(child.right).toBe(parent.right);
				expect(label.getBoundingClientRect().right).toBeLessThan(
					chevron.getBoundingClientRect().left + 1
				);
				const childLabel = labelOf(item, 'Reports');
				expect(childLabel.getBoundingClientRect().right).toBeLessThan(
					label.getBoundingClientRect().right
				);
			});

			it('points a collapsed parent’s chevron toward the start of the line', async () => {
				const chevronRotation = async (dir: string) => {
					const target = addToBody(`<div dir="${dir}"></div>`) as HTMLElement;
					await setup({}, target);
					const documents = page
						.elementLocator(target)
						.getByRole('treeitem', { name: 'Documents' });
					const chevron = documents.element().querySelector('svg')!;
					return getComputedStyle(chevron).rotate;
				};

				expect(await chevronRotation('ltr')).toBe('-90deg');
				expect(await chevronRotation('rtl')).toBe('90deg');
			});
		});
	});

	describe('pointer', () => {
		it('selects and focuses a node on a click', async () => {
			const context = await setup();

			await context.item('README.md').click();

			await expect.element(context.item('README.md')).toHaveFocus();
			await expectSelected(context, 'README.md');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith('readme');
		});

		it('toggles a parent on a click, selecting it', async () => {
			const context = await setup();

			await context.item('Documents').click();
			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');
			await expectSelected(context, 'Documents');

			await context.item('Documents').click();
			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'false');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith('documents');
		});

		it('clicks a child without toggling its parent', async () => {
			const context = await setup({ expanded: ['documents'] });

			await context.item('Notes.txt').click();

			await expect.element(context.item('Documents')).toHaveAttribute('aria-expanded', 'true');
			await expectSelected(context, 'Notes.txt');
		});

		it('focuses a node clicked without focus, as from Safari or assistive technology', async () => {
			const context = await setup();

			// A plain click() moves no focus, as Safari's and assistive technology's don't.
			(context.item('Photos').element() as HTMLElement).click();

			await expect.element(context.item('Photos')).toHaveFocus();
			await expectSelected(context, 'Photos');
		});

		it('ignores a click on a disabled node, apart from focusing it', async () => {
			const context = await setup();

			await context.item('Music').click({ force: true });

			await expect.element(context.item('Music')).toHaveFocus();
			await expect.element(context.item('Music')).toHaveAttribute('aria-expanded', 'false');
			expect(context.onchange).not.toHaveBeenCalled();
		});
	});

	it('writes the selected value back through bind:value', async () => {
		let bound: string | undefined;
		await render(TreeView, {
			label: 'Files',
			nodes: files,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});

		await page.getByRole('treeitem', { name: 'Photos' }).click();

		expect(bound).toBe('photos');
	});

	it('does not report a click on the selected node', async () => {
		const { item, onchange } = await setup({ value: 'readme' });

		await item('README.md').click();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('shows a value and expanded parents set by the parent without reporting them', async () => {
		const context = await setup();

		await context.rerender({ value: 'q1', expanded: ['documents', 'reports'] });

		await expectSelected(context, 'Q1.pdf');
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('renders nodes through the node snippet, keeping their names', async () => {
		const { item } = await setup({ node: strongLabel });

		await expect.element(item('Photos')).toHaveAccessibleName('Photos');
		const content = item('Photos').element().querySelector('strong')!;
		expect(getComputedStyle(content).fontWeight).toBe('700');
	});

	describe('look', () => {
		it('indents each level by a chevron and a gap, lining leaves up with their siblings', async () => {
			const { item } = await setup({ expanded: ['documents', 'reports'] });
			const start = (name: string) => labelOf(item, name).getBoundingClientRect().left;
			const cap = capRect(labelOf(item, 'Documents')).height;

			const step = start('Reports') - start('Documents');
			expect(step).toBeCloseTo(cap + 4, 1);
			expect(start('Q1.pdf') - start('Reports')).toBeCloseTo(step, 1);
			expect(start('Music')).toBe(start('Documents'));
			expect(start('README.md')).toBe(start('Documents'));
			expect(start('Notes.txt')).toBe(start('Reports'));
		});

		it.each(textSizedIconFonts)(
			"in %s, centres the chevron on the label's cap height, as tall and stroked like the label",
			async (_, wrapper) => {
				const { item } = await setup({ expanded: ['documents'] }, wrapper?.());
				const chevron = (name: string) => item(name).element().querySelector<SVGSVGElement>('svg')!;

				expectTextSizedIcon(chevron('Documents'), capRect(labelOf(item, 'Documents')));
				// Turned along the line, a collapsed parent's ink no longer spans its box's width, which
				// expectTextSizedIcon expects, so only its box is checked against the cap height.
				const cap = capRect(labelOf(item, 'Reports'));
				expect(rect(chevron('Reports')).height).toBeCloseTo(cap.height, 0);
				expect(rect(chevron('Reports')).top).toBeCloseTo(cap.top, 0);
			}
		);

		it('turns an expanded parent’s chevron to point down', async () => {
			const { item } = await setup({ expanded: ['documents'] });

			const chevron = (name: string) => item(name).element().querySelector('svg')!;
			expect(getComputedStyle(chevron('Documents')).rotate).toBe('0deg');
			expect(getComputedStyle(chevron('Reports')).rotate).toBe('-90deg');
			expect(item('Notes.txt').element().querySelector('svg')).toBeNull();
		});

		it('tints the selected node with the accent color', async () => {
			const { item } = await setup({ value: 'photos' });
			overrideAccent();

			expectAccentHighlight(item('Photos').element(), item('README.md').element());
		});

		it('marks the selected node with the system selection colors in forced colors mode', async () => {
			await forceColors();
			const { item } = await setup({ value: 'photos' });

			const selected = systemColors('SelectedItem', 'SelectedItemText');
			const style = getComputedStyle(item('Photos').element());
			expect([style.backgroundColor, style.color]).toEqual(selected);
			expect(getComputedStyle(item('README.md').element()).backgroundColor).not.toBe(selected[0]);
		});

		it('draws a focus ring in the accent color around the focused node alone', async () => {
			const context = await setup({ expanded: ['documents'] });
			overrideAccent();
			await focusTree(context, 'Documents');

			expectAccentFocusRing(context.item('Documents').element());
			expect(getComputedStyle(context.item('Reports').element()).outlineStyle).toBe('none');
		});

		it('dims a disabled node', async () => {
			const { item } = await setup();

			const style = getComputedStyle(item('Music').element());
			expect(style.opacity).toBe('0.5');
			expect(style.cursor).toBe('not-allowed');
		});

		it('tints a node on hover, unless disabled', async () => {
			const { item } = await setup();
			const [photos, music] = [item('Photos').element(), item('Music').element()];
			const [enabledBefore, disabledBefore] = [background(photos), background(music)];

			await userEvent.hover(item('Photos'));
			expect(background(photos)).not.toBe(enabledBefore);

			await userEvent.hover(item('Music'));
			expect(background(music)).toBe(disabledBefore);
		});

		it('takes the surrounding font', async () => {
			const wrapper = fontWrapper();
			const { item } = await setup({}, wrapper);

			expect(fontOf(item('Photos').element())).toEqual(fontOf(wrapper));
		});

		it('styles itself with the design tokens, which consumers can override', async () => {
			const { item } = await setup();
			const padding = () => getComputedStyle(item('Photos').element()).paddingTop;
			expect(padding()).toBe('4px');

			overrideToken('--ui-space-1', '6px');

			expect(padding()).toBe('6px');
		});
	});
});

describe('TreeView attributes', () => {
	it('takes its name from a visible label through aria-labelledby', async () => {
		addToBody('<h2 id="files-heading">Project files</h2>');
		await setup({ label: undefined, 'aria-labelledby': 'files-heading' });

		const tree = page.getByRole('tree');
		await expect.element(tree).toHaveAccessibleName('Project files');
		await expect.element(tree).not.toHaveAttribute('aria-label');
	});

	it('merges a consumer class with its own and puts it and style on the tree', async () => {
		const { tree } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect([...tree.element().classList]).toEqual(expect.arrayContaining(['tree-view', 'wide']));
		expect(tree.element().classList).not.toContain('hidden');
		expect(getComputedStyle(tree.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.padded { padding: 20px }</style>');
		const { tree } = await setup({ class: 'padded' });

		expect(getComputedStyle(tree.element()).paddingTop).toBe('20px');
	});

	it('passes other attributes to the tree', async () => {
		const { tree } = await setup({ id: 'file-tree', 'data-testid': 'files' });

		await expect.element(tree).toHaveAttribute('id', 'file-tree');
		await expect.element(tree).toHaveAttribute('data-testid', 'files');
	});

	it('binds ref to the tree', async () => {
		let ref: HTMLUListElement | null | undefined;
		await render(TreeView, {
			label: 'Files',
			nodes: files,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('tree', { name: 'Files' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<TreeViewProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'list' },
			// @ts-expect-error `aria-label` is owned.
			{ 'aria-label': 'Other' }
		];
		await setup(Object.assign({}, ...owned) as Partial<TreeViewProps>);

		await expect.element(page.getByRole('tree')).toHaveAccessibleName('Files');
	});

	it.each([
		['onkeydown', () => userEvent.keyboard('{End}')],
		['onclick', () => page.getByRole('treeitem', { name: 'Photos' }).click()]
	] as const)('runs a consumer %s before its own', async (handler, act) => {
		const consumer = vi.fn();
		const context = await setup({ [handler]: consumer });
		await focusTree(context, 'Documents');

		await act();

		expect(consumer).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(consumer.mock.invocationCallOrder[0]).toBeLessThan(
			context.onchange.mock.invocationCallOrder[0]
		);
	});

	it.each([
		['onkeydown', () => userEvent.keyboard('{End}')],
		['onclick', () => page.getByRole('treeitem', { name: 'Photos' }).click()]
	] as const)(
		'skips its own handling when a consumer %s prevents the default',
		async (handler, act) => {
			const consumer = vi.fn((event: Event) => {
				event.preventDefault();
			});
			const context = await setup({ [handler]: consumer });
			await focusTree(context, 'Documents');

			await act();

			expect(context.onchange).not.toHaveBeenCalled();
		}
	);

	it('runs consumer focus handlers alongside its own', async () => {
		const onfocusin = vi.fn();
		const onfocusout = vi.fn();
		const context = await setup({ value: 'photos', onfocusin, onfocusout }, betweenButtons());
		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await focusTree(context, 'Photos');
		await userEvent.keyboard('{ArrowUp}');

		await userEvent.tab();
		await userEvent.tab({ shift: true });

		const targets = (handler: typeof onfocusin) =>
			handler.mock.calls.map(([event]) => (event as FocusEvent).target);
		const [photos, music] = [context.item('Photos').element(), context.item('Music').element()];
		expect(targets(onfocusin)).toEqual([photos, music, photos]);
		expect(targets(onfocusout)).toEqual([photos, music]);
		await expect.element(context.item('Photos')).toHaveFocus();
	});

	it('passes through handlers it does not use', async () => {
		const onpointerdown = vi.fn();
		const { item } = await setup({ onpointerdown });

		await item('Photos').click();

		expect(onpointerdown).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
	});
});
