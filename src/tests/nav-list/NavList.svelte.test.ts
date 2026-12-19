import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { NavList, type NavListProps } from '#lib';
import {
	background,
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { textsOf } from '../fixtures/element-texts.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { countOf, mailSections, type CountedLink } from '../fixtures/mail-sections.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, resolvedColor, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

type Props = NavListProps;

async function setup(props: Partial<Props> = {}, target?: HTMLElement) {
	const result = await render(NavList, {
		target,
		props: { sections: mailSections, ...props }
	});
	const root = result.container.querySelector<HTMLElement>(':scope > .nav-list')!;
	const link = (name: string | RegExp) => page.getByRole('link', { name });
	const trailingOf = (name: string | RegExp) =>
		link(name).element().querySelector<HTMLElement>('.trailing')!;
	return { ...result, root, link, trailingOf };
}

const linkNames = ['Inbox', 'Drafts', 'Receipts', 'Travel'];

describe('NavList', () => {
	it('lists each section’s links in order, linking each to its href', async () => {
		await setup();

		const lists = page.getByRole('list').all();
		expect(lists).toHaveLength(2);
		const names = lists.map((list) => textsOf(list.getByRole('link').elements()));
		expect(names).toEqual([
			['Inbox', 'Drafts'],
			['Receipts', 'Travel']
		]);
		await expect
			.element(page.getByRole('link', { name: 'Travel' }))
			.toHaveAttribute('href', '/folders/travel');
	});

	it('names a section’s list by its heading, shown above the links', async () => {
		await setup();

		const folders = page.getByRole('list', { name: 'Folders' });
		await expect.element(folders).toBeInTheDocument();
		const heading = page.getByText('Folders', { exact: true });
		await expect.element(heading).toBeVisible();
		expect(rect(heading.element()).bottom).toBeLessThanOrEqual(
			rect(folders.getByRole('link', { name: 'Receipts' }).element()).top
		);
	});

	it('leaves the list of a section with no heading unnamed, with no heading shown', async () => {
		const { root } = await setup();

		const [first] = page.getByRole('list').all();
		await expect.element(first).toHaveAccessibleName('');
		// The first section's links come first, with no heading text above them.
		expect(root.textContent.trim()).toMatch(/^Inbox/);
	});

	it('marks the link whose href is current as the current page, and no other', async () => {
		const { root, link } = await setup({ current: '/folders/receipts' });

		await expect.element(link('Receipts')).toHaveAttribute('aria-current', 'page');
		expect(root.querySelectorAll('[aria-current]')).toHaveLength(1);
	});

	it('marks no link when no href matches the current page', async () => {
		const { root } = await setup({ current: '/folders' });

		expect(root.querySelectorAll('[aria-current]')).toHaveLength(0);
	});

	it('moves the mark when the current page changes', async () => {
		const { link, rerender } = await setup({ current: '/inbox' });

		await rerender({ current: '/drafts' });

		await expect.element(link('Drafts')).toHaveAttribute('aria-current', 'page');
		await expect.element(link('Inbox')).not.toHaveAttribute('aria-current');
	});

	it('shows the trailing snippet at the end of each link, as part of its name', async () => {
		const { link, trailingOf } = await setup({ trailing: countOf });

		await expect.element(link('Inbox 12')).toBeInTheDocument();
		await expect.element(link('Travel 7')).toBeInTheDocument();
		const inbox = rect(link('Inbox 12').element());
		const count = rect(trailingOf('Inbox 12'));
		expect(inbox.right - count.right).toBeCloseTo(
			Number.parseFloat(getComputedStyle(link('Inbox 12').element()).paddingRight),
			0
		);
	});

	it('shows nothing after the label without a trailing snippet', async () => {
		const { link } = await setup();

		for (const name of linkNames) {
			await expect.element(link(name)).toHaveAccessibleName(name);
			expect(link(name).element().textContent.trim()).toBe(name);
		}
	});

	it('puts the trailing content at the left end in right-to-left text', async () => {
		rightToLeftPage();
		const { link, trailingOf } = await setup({ trailing: countOf });

		const inbox = link('Inbox 12').element();
		const label = rect(inbox.querySelector('.label')!);
		const count = rect(trailingOf('Inbox 12'));
		expect(count.right).toBeLessThan(label.left);
		expect(count.left - rect(inbox).left).toBeCloseTo(
			Number.parseFloat(getComputedStyle(inbox).paddingLeft),
			0
		);
	});

	it('stacks its links, each filling the list’s width', async () => {
		const { root, link } = await setup({ style: 'width: 16rem' });

		const boxes = linkNames.map((name) => rect(link(name).element()));
		for (const [index, box] of boxes.entries()) {
			expect(box.width).toBeCloseTo(rect(root).width, 0);
			if (index > 0) expect(box.top).toBeGreaterThanOrEqual(boxes[index - 1].bottom);
		}
	});

	it('wraps a long label inside its link, keeping the trailing content on one line', async () => {
		const long: CountedLink = {
			label: 'Supercalifragilisticexpialidocious'.repeat(3),
			href: '/long',
			count: 1234
		};
		const { root, link, trailingOf } = await setup({
			sections: [{ links: [long] }],
			trailing: countOf,
			style: 'width: 10rem'
		});

		const box = rect(link(/^Supercal/).element());
		expect(box.right).toBeLessThanOrEqual(rect(root).right);
		const count = trailingOf(/^Supercal/);
		expect(count.textContent.trim()).toBe('1234');
		const range = document.createRange();
		range.selectNodeContents(count.querySelector('span')!.firstChild!);
		// One box per line the count's text takes.
		expect(range.getClientRects()).toHaveLength(1);
		expect(rect(count).width).toBeCloseTo(count.scrollWidth, 0);
	});

	it('moves focus through every link with Tab, the current page included', async () => {
		const { link } = await setup({ current: '/drafts' });

		for (const name of linkNames) {
			await focusByTab(link(name));
		}
	});

	it('tints a hovered link with the accent and rings a focused one', async () => {
		overrideAccent();
		const { link } = await setup();

		await expectAccentHoverTint(link('Drafts'));
		await focusByTab(link('Inbox'));
		expectAccentFocusRing(link('Inbox').element());
	});

	it('shows the current page on a stronger accent tint, in the heading weight', async () => {
		overrideAccent();
		overrideToken('--ui-font-weight-heading', '800');
		const { link } = await setup({ current: '/inbox' });

		const current = link('Inbox').element();
		expect(background(current)).toBe(
			resolvedColor('color-mix(in oklch, oklch(50% 0.2 140) 15%, var(--ui-color-bg))')
		);
		expect(getComputedStyle(current).fontWeight).toBe('800');
		expect(getComputedStyle(link('Drafts').element()).fontWeight).toBe('400');
	});

	it('keeps the current page’s tint while it is hovered', async () => {
		overrideAccent();
		const { link } = await setup({ current: '/inbox' });

		await userEvent.hover(link('Inbox'));

		expect(background(link('Inbox').element())).toBe(
			resolvedColor('color-mix(in oklch, oklch(50% 0.2 140) 15%, var(--ui-color-bg))')
		);
	});

	it('draws links in the text color, and headings and trailing content in the muted color', async () => {
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');
		overrideToken('--ui-color-fg-muted', 'oklch(60% 0.1 200)');
		const { link, trailingOf } = await setup({ trailing: countOf });

		const link_ = getComputedStyle(link('Inbox 12').element());
		expect([link_.color, link_.textDecorationLine]).toEqual(['oklch(0.3 0.1 30)', 'none']);
		expect(getComputedStyle(trailingOf('Inbox 12')).color).toBe('oklch(0.6 0.1 200)');
		expect(getComputedStyle(page.getByText('Folders').element()).color).toBe('oklch(0.6 0.1 200)');
	});

	it('shows the current page as a selected item, and other links in the link color, in forced colors mode', async () => {
		await forceColors();
		const { link, trailingOf } = await setup({ current: '/inbox', trailing: countOf });

		const [linkText, selectedItem, selectedItemText] = systemColors(
			'LinkText',
			'SelectedItem',
			'SelectedItemText'
		);
		const current = getComputedStyle(link('Inbox 12').element());
		expect([current.backgroundColor, current.color]).toEqual([selectedItem, selectedItemText]);
		expect(getComputedStyle(trailingOf('Inbox 12')).color).toBe(selectedItemText);
		expect(getComputedStyle(link('Drafts 3').element()).color).toBe(linkText);
		expect(getComputedStyle(trailingOf('Drafts 3')).color).toBe(linkText);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		const { link } = await setup({}, wrapper);

		expect(fontOf(link('Inbox').element())).toEqual(fontOf(wrapper));
	});

	it('sizes its headings to three quarters of the surrounding text', async () => {
		const wrapper = fontWrapper();
		await setup({}, wrapper);

		const heading = page.getByText('Folders', { exact: true }).element();
		expect(Number.parseFloat(getComputedStyle(heading).fontSize)).toBeCloseTo(
			0.75 * Number.parseFloat(getComputedStyle(wrapper).fontSize),
			1
		);
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { link } = await setup();
		const inbox = link('Inbox').element();

		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-space-2', '13px');

		const style = getComputedStyle(inbox);
		expect([style.borderTopLeftRadius, style.paddingInlineStart]).toEqual(['9px', '13px']);
	});
});

describe('NavList attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { root } = await setup({ class: ['side', { hidden: false }], style: 'width: 20rem' });

		expect([...root.classList]).toEqual(expect.arrayContaining(['nav-list', 'side']));
		expect(root.classList.contains('hidden')).toBe(false);
		expect(getComputedStyle(root).width).toBe('320px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.tinted { color: oklch(40% 0.1 100) }</style>');
		const { root } = await setup({ class: 'tinted' });

		expect(getComputedStyle(root).color).toBe('oklch(0.4 0.1 100)');
	});

	it('passes other attributes to its root', async () => {
		const { root } = await setup({ 'data-testid': 'folders', id: 'mail-nav' });

		expect(root.dataset.testid).toBe('folders');
		expect(root.id).toBe('mail-nav');
	});

	it('binds ref to its root', async () => {
		let ref: HTMLDivElement | null | undefined;
		const { container } = await render(NavList, {
			sections: mailSections,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(container.querySelector(':scope > .nav-list'));
	});

	it('keeps the attributes it owns', async () => {
		// @ts-expect-error `children` is owned.
		const owned: Partial<Props> = { children: undefined };
		const { link } = await setup(owned);

		await expect.element(link('Inbox')).toBeInTheDocument();
	});
});
