import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Dialog, type DialogProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { isOnTop } from '../fixtures/on-top.js';
import { resolvedColor } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';
import { resizeViewport } from '../fixtures/viewport.js';

const buttons = '<button type="button">Keep</button><button type="button">Delete</button>';

async function setup(props: Partial<ComponentProps<typeof Dialog>> = {}) {
	const onopenchange = vi.fn();
	const opener = addToBody('<button type="button">Open</button>') as HTMLButtonElement;
	const result = await render(Dialog, {
		heading: textSnippet('Delete file'),
		children: textSnippet(buttons),
		onopenchange,
		...props
	});
	const dialog = page.getByRole('dialog', { name: 'Delete file' });
	const keep = page.getByRole('button', { name: 'Keep' });
	const remove = page.getByRole('button', { name: 'Delete' });
	return { ...result, dialog, keep, remove, opener, onopenchange };
}

/** Focuses the button outside the dialog, then opens the dialog as that button would. */
async function openFromOpener(props: Partial<ComponentProps<typeof Dialog>> = {}) {
	const result = await setup(props);
	await userEvent.click(result.opener);
	await result.rerender({ open: true });
	await expect.element(result.dialog).toBeVisible();
	return result;
}

describe('Dialog', () => {
	it('renders nothing visible while closed', async () => {
		await setup();

		await expect
			.element(page.getByRole('dialog', { name: 'Delete file', includeHidden: true }))
			.not.toBeVisible();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Keep', includeHidden: true }))
			.not.toBeVisible();
	});

	it('opens as a modal dialog named by its heading', async () => {
		const { dialog } = await setup({ open: true });

		await expect.element(dialog).toBeVisible();
		expect(dialog.element().matches(':modal')).toBe(true);
		await expect.element(dialog).toHaveAttribute('aria-modal', 'true');
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Delete file' }))
			.toBeVisible();
	});

	it('takes its accessible description from description, rendering none without one', async () => {
		const { dialog, rerender } = await setup({ open: true, description: 'This cannot be undone.' });

		await expect.element(dialog).toHaveAccessibleDescription('This cannot be undone.');
		await expect.element(page.getByText('This cannot be undone.')).toBeVisible();

		await rerender({ description: undefined });

		await expect.element(dialog).not.toHaveAttribute('aria-describedby');
		await expect.element(page.getByText('This cannot be undone.')).not.toBeInTheDocument();
	});

	it('moves focus to its first tabbable element when it opens', async () => {
		const { keep } = await openFromOpener();

		await expect.element(keep).toHaveFocus();
	});

	it('makes the rest of the page inert while open', async () => {
		const { opener, keep } = await openFromOpener();

		// No user action can reach an inert element, so script stands in for assistive technology trying to.
		opener.focus();

		await expect.element(keep).toHaveFocus();
		expect(isOnTop(opener)).toBe(false);
	});

	it.each([
		['Tab from the last element', 'Delete', '{Tab}', 'Keep'],
		['Shift+Tab from the first element', 'Keep', '{Shift>}{Tab}{/Shift}', 'Delete']
	])('wraps focus on %s', async (_, from, keys, to) => {
		await openFromOpener();
		await userEvent.click(page.getByRole('button', { name: from }));

		await userEvent.keyboard(keys);

		await expect.element(page.getByRole('button', { name: to })).toHaveFocus();
	});

	it('moves Tab between elements in between as usual', async () => {
		const { keep, remove } = await openFromOpener();

		await userEvent.keyboard('{Tab}');
		await expect.element(remove).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(keep).toHaveFocus();
	});

	it('moves Shift+Tab from the dialog itself to its last element', async () => {
		const { dialog, remove } = await openFromOpener();
		// With tabbable content no user action puts focus on the dialog itself, but script can.
		dialog.element().focus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(remove).toHaveFocus();
	});

	it.each([
		['disabled', '<button type="button" disabled>Skipped</button>'],
		['hidden', '<button type="button" hidden>Skipped</button>'],
		['out of the tab order', '<button type="button" tabindex="-1">Skipped</button>'],
		['invisible', '<button type="button" style="visibility: hidden">Skipped</button>'],
		['inert', '<div inert><button type="button">Skipped</button></div>']
	])('wraps past an element Tab skips because it is %s', async (_, skipped) => {
		await openFromOpener({ children: textSnippet(`${skipped}${buttons}${skipped}`) });
		const keep = page.getByRole('button', { name: 'Keep' });
		const remove = page.getByRole('button', { name: 'Delete' });
		await userEvent.click(remove);

		await userEvent.keyboard('{Tab}');
		await expect.element(keep).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(remove).toHaveFocus();
	});

	it.each([
		['checked', 'Large'],
		['first', 'Small']
	])('wraps Tab from a radio group, whose %s radio is its one tab stop', async (_, stop) => {
		await openFromOpener({
			children: textSnippet(
				'<button type="button">Keep</button>' +
					'<label><input type="radio" name="size" value="small">Small</label>' +
					`<label><input type="radio" name="size" value="large" ${stop === 'Large' ? 'checked' : ''}>Large</label>` +
					'<label><input type="radio" name="size" value="huge">Huge</label>'
			)
		});
		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('radio', { name: stop })).toHaveFocus();

		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('button', { name: 'Keep' })).toHaveFocus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(page.getByRole('radio', { name: stop })).toHaveFocus();
	});

	it('wraps Tab in the order positive tabindex sets', async () => {
		await openFromOpener({
			children: textSnippet(
				'<button type="button">Keep</button><button type="button" tabindex="1">First</button>'
			)
		});
		const first = page.getByRole('button', { name: 'First' });
		const keep = page.getByRole('button', { name: 'Keep' });
		// Opening focuses the first element in document order, whatever its tabindex.
		await expect.element(keep).toHaveFocus();

		await userEvent.keyboard('{Tab}');
		await expect.element(first).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(keep).toHaveFocus();
	});

	it('wraps Shift+Tab past a region that is not editable', async () => {
		const { keep, remove } = await openFromOpener({
			children: textSnippet(
				'<button type="button">Keep</button><button type="button">Delete</button><div contenteditable="false">Note</div>'
			)
		});
		await expect.element(keep).toHaveFocus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(remove).toHaveFocus();
	});

	it('wraps Tab between links and fields as well as buttons', async () => {
		await openFromOpener({
			children: textSnippet(
				'<a href="#help">Help</a><textarea aria-label="Reason"></textarea><input aria-label="Name">'
			)
		});
		const link = page.getByRole('link', { name: 'Help' });
		const field = page.getByRole('textbox', { name: 'Name' });
		await expect.element(link).toHaveFocus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(field).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(link).toHaveFocus();
	});

	it.each([
		[
			'a select',
			'<select aria-label="Size"><option>Small</option></select>',
			() => page.getByRole('combobox', { name: 'Size' })
		],
		[
			'a summary',
			'<details><summary>More</summary>Details</details>',
			() => page.getByText('More', { exact: true })
		],
		[
			'an editable region',
			'<div contenteditable aria-label="Notes" role="textbox"></div>',
			() => page.getByRole('textbox', { name: 'Notes' })
		],
		[
			'a video with controls',
			'<video controls aria-label="Intro"></video>',
			() => page.getByLabelText('Intro')
		]
	])('lets Tab reach %s at the end before wrapping', async (_, html, last) => {
		await openFromOpener({ children: textSnippet(`<button type="button">Keep</button>${html}`) });

		await userEvent.keyboard('{Tab}');
		await expect.element(last()).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('button', { name: 'Keep' })).toHaveFocus();
	});

	it('treats each unnamed radio as its own tab stop', async () => {
		await openFromOpener({
			children: textSnippet(
				'<label><input type="radio">Small</label><label><input type="radio">Large</label>'
			)
		});
		await expect.element(page.getByRole('radio', { name: 'Small' })).toHaveFocus();

		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('radio', { name: 'Large' })).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('radio', { name: 'Small' })).toHaveFocus();
	});

	it('moves focus on opening to an element of the content marked autofocus', async () => {
		await openFromOpener({
			children: textSnippet(`<p tabindex="-1" autofocus>Read this first.</p>${buttons}`)
		});

		await expect.element(page.getByText('Read this first.')).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('button', { name: 'Keep' })).toHaveFocus();
	});

	it.each(['Control', 'Alt', 'Meta'])(
		'leaves %s+Tab from the last element to the browser',
		async (modifier) => {
			const onkeydown = vi.fn();
			const { remove } = await openFromOpener({ onkeydown });
			await userEvent.click(remove);

			await userEvent.keyboard(`{${modifier}>}{Tab}{/${modifier}}`);

			expect(onkeydown).toHaveBeenCalledWith(
				expect.objectContaining({ key: 'Tab', defaultPrevented: false })
			);
		}
	);

	it('moves Shift+Tab from an untabbable element between the stops to the one before it', async () => {
		await openFromOpener({
			children: textSnippet(
				'<button type="button">Keep</button><p tabindex="-1" autofocus>Read this first.</p>' +
					'<button type="button">Delete</button>'
			)
		});
		await expect.element(page.getByText('Read this first.')).toHaveFocus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(page.getByRole('button', { name: 'Keep' })).toHaveFocus();
	});

	it.each([
		['Escape', () => userEvent.keyboard('{Escape}')],
		['its close button', () => userEvent.click(page.getByRole('button', { name: 'Close' }))]
	])('keeps focus a consumer moves in onopenchange on closing from %s', async (_, closeIt) => {
		const elsewhere = addToBody('<button type="button">Elsewhere</button>') as HTMLElement;
		const { opener } = await openFromOpener({
			closeLabel: 'Close',
			onopenchange: (open: boolean) => {
				if (!open) elsewhere.focus();
			}
		});

		await closeIt();

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.poll(() => document.activeElement).toBe(elsewhere);
		expect(document.activeElement).not.toBe(opener);
	});

	it('returns focus to where it was when the parent closes it', async () => {
		const { opener, rerender } = await openFromOpener();

		await rerender({ open: false });

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(document.activeElement).toBe(opener);
	});

	it('includes its close button in the cycle, after the content', async () => {
		const { keep, remove } = await openFromOpener({ closeLabel: 'Close' });
		const close = page.getByRole('button', { name: 'Close' });

		await expect.element(keep).toHaveFocus();
		await userEvent.click(remove);
		await userEvent.keyboard('{Tab}');
		await expect.element(close).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(keep).toHaveFocus();
	});

	it('keeps focus on the dialog when it holds nothing tabbable', async () => {
		const { dialog } = await openFromOpener({ children: textSnippet('The file is gone.') });
		await expect.element(dialog).toHaveFocus();

		await userEvent.keyboard('{Tab}');
		await expect.element(dialog).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(dialog).toHaveFocus();
	});

	it('closes on Escape, reports it and returns focus to where it was', async () => {
		const { dialog, opener, onopenchange } = await openFromOpener();

		await userEvent.keyboard('{Escape}');

		await expect.element(dialog).not.toBeInTheDocument();
		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		expect(document.activeElement).toBe(opener);
	});

	it('closes from its close button, reports it and returns focus to where it was', async () => {
		const { opener, onopenchange } = await openFromOpener({ closeLabel: 'Close' });

		await userEvent.click(page.getByRole('button', { name: 'Close' }));

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		await expect.poll(() => document.activeElement).toBe(opener);
	});

	it('closes from a form with method="dialog" in its content, and reports it', async () => {
		const { opener, onopenchange } = await openFromOpener({
			children: textSnippet('<form method="dialog"><button>Done</button></form>')
		});

		await userEvent.click(page.getByRole('button', { name: 'Done' }));

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		expect(document.activeElement).toBe(opener);
	});

	it('writes the open state back through bind:open', async () => {
		let bound = true;
		await render(Dialog, {
			heading: textSnippet('Delete file'),
			children: textSnippet(buttons),
			closeLabel: 'Close',
			get open() {
				return bound;
			},
			set open(next) {
				bound = next;
			}
		});

		await userEvent.click(page.getByRole('button', { name: 'Close' }));

		expect(bound).toBe(false);
	});

	it('opens and closes with an open state set by the parent, without reporting it', async () => {
		const onclose = vi.fn();
		const { dialog, rerender, onopenchange } = await setup({ onclose });

		await rerender({ open: true });
		await expect.element(dialog).toBeVisible();
		await rerender({ open: false });
		await expect.element(dialog).not.toBeInTheDocument();

		await expect.poll(() => onclose).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('stays open when reopened by the parent before its close event arrives', async () => {
		const onclose = vi.fn();
		const { dialog, rerender, onopenchange } = await setup({ open: true, onclose });

		await rerender({ open: false });
		await rerender({ open: true });

		await expect.poll(() => onclose).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		await expect.element(dialog).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('renders a close button only when given its label', async () => {
		const { rerender } = await setup({ open: true });

		await expect.element(page.getByRole('button', { name: 'Close' })).not.toBeInTheDocument();

		await rerender({ closeLabel: 'Close' });

		const close = page.getByRole('button', { name: 'Close' });
		await expect.element(close).toHaveAttribute('type', 'button');
		expect(close.element().querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
	});

	it.each([
		['ltr', (box: DOMRect, close: DOMRect) => box.right - close.right],
		['rtl', (box: DOMRect, close: DOMRect) => close.left - box.left]
	] as const)(
		'in %s, puts the close button in the top end corner, clear of the heading',
		async (dir, endGap) => {
			const container = addToBody(`<div dir="${dir}"></div>`) as HTMLElement;
			await render(Dialog, {
				target: container,
				props: {
					heading: textSnippet('A heading long enough to reach the close button in its corner'),
					children: textSnippet('Content'),
					closeLabel: 'Close',
					open: true
				}
			});

			const box = page.getByRole('dialog').element().getBoundingClientRect();
			const closeButton = page.getByRole('button', { name: 'Close' }).element();
			const close = closeButton.getBoundingClientRect();
			const heading = page.getByRole('heading').element();
			const headingBox = heading.getBoundingClientRect();
			const endPadding = parseFloat(getComputedStyle(heading).paddingInlineEnd);

			// Inside the 1px border, by the 12px of --ui-space-3.
			expect(endGap(box, close)).toBeCloseTo(13, 0);
			expect(close.top - box.top).toBeCloseTo(13, 0);
			// The heading's text may run right up to the end of its content box, so that stops short of the button.
			if (dir === 'ltr') expect(headingBox.right - endPadding).toBeLessThanOrEqual(close.left);
			else expect(headingBox.left + endPadding).toBeGreaterThanOrEqual(close.right);
		}
	);

	it('is 32rem wide where there is room, and keeps 1rem from the viewport edges where not', async () => {
		await resizeViewport(1280, 800);
		const { dialog } = await setup({ open: true });
		await expect.poll(() => dialog.element().getBoundingClientRect().width).toBe(512);

		await resizeViewport(400, 800);

		await expect.poll(() => dialog.element().getBoundingClientRect().left).toBeCloseTo(16, 0);
		expect(dialog.element().getBoundingClientRect().right).toBeCloseTo(400 - 16, 0);
	});

	it('keeps 1rem from the top and bottom of the viewport, scrolling content too tall for it', async () => {
		const paragraphs = Array.from({ length: 40 }, () => '<p>A paragraph of terms.</p>').join('');
		const { dialog } = await setup({ open: true, children: textSnippet(paragraphs) });
		const element = dialog.element();
		const viewport = document.documentElement.clientHeight;

		expect(element.getBoundingClientRect().top).toBeCloseTo(16, 0);
		expect(element.getBoundingClientRect().bottom).toBeCloseTo(viewport - 16, 0);
		expect(element.scrollHeight).toBeGreaterThan(element.clientHeight);
	});

	it('dims the page behind it with the backdrop token, which a subtree theme and a consumer class override', async () => {
		addToBody('<style>.confirm::backdrop { background: oklch(50% 0.1 140 / 0.5) }</style>');
		const backdrop = (element: Element) => getComputedStyle(element, '::backdrop').backgroundColor;
		const { dialog, rerender } = await setup({ open: true });
		expect(backdrop(dialog.element())).toBe(resolvedColor('var(--ui-color-backdrop)'));

		dialog
			.element()
			.parentElement!.style.setProperty('--ui-color-backdrop', 'oklch(30% 0.1 140 / 0.7)');
		expect(backdrop(dialog.element())).toBe('oklch(0.3 0.1 140 / 0.7)');

		await rerender({ class: 'confirm' });
		expect(backdrop(dialog.element())).toBe('oklch(0.5 0.1 140 / 0.5)');
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { dialog } = await setup({ open: true });
		const style = () => getComputedStyle(dialog.element());
		expect(style().borderTopLeftRadius).toBe('6px');

		overrideToken('--ui-radius-md', '12px');
		overrideToken('--ui-color-bg', 'oklch(95% 0.02 140)');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 140)');
		overrideToken('--ui-color-border', 'oklch(50% 0.1 140)');

		expect(style().borderTopLeftRadius).toBe('12px');
		expect(style().backgroundColor).toBe('oklch(0.95 0.02 140)');
		expect(style().color).toBe('oklch(0.3 0.1 140)');
		expect(style().borderTopColor).toBe('oklch(0.5 0.1 140)');
	});

	it('colors its description with the muted foreground token', async () => {
		await setup({ open: true, description: 'This cannot be undone.' });

		overrideToken('--ui-color-fg-muted', 'oklch(45% 0.1 140)');

		expect(getComputedStyle(page.getByText('This cannot be undone.').element()).color).toBe(
			'oklch(0.45 0.1 140)'
		);
	});

	it('sets its heading in the heading tokens, which consumers can override', async () => {
		await setup({ open: true });
		const heading = () =>
			getComputedStyle(page.getByRole('heading', { name: 'Delete file' }).element());
		expect(heading().fontSize).toBe('18px');
		expect(heading().fontWeight).toBe('600');
		expect(parseFloat(heading().lineHeight)).toBeCloseTo(18 * 1.4);

		overrideToken('--ui-font-size-heading', '20px');
		overrideToken('--ui-font-weight-heading', '700');
		overrideToken('--ui-line-height-heading', '1.5');

		expect(heading().fontSize).toBe('20px');
		expect(heading().fontWeight).toBe('700');
		expect(heading().lineHeight).toBe('30px');
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Dialog, {
			target: wrapper,
			props: { heading: textSnippet('Delete file'), children: textSnippet(buttons), open: true }
		});

		expect(fontOf(page.getByRole('button', { name: 'Keep' }).element().parentElement!)).toEqual(
			fontOf(wrapper)
		);
	});

	it('draws a focus ring on its close button in the accent color for keyboard focus', async () => {
		await openFromOpener({ closeLabel: 'Close' });
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		const close = page.getByRole('button', { name: 'Close' });

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(close).toHaveFocus();
		const style = getComputedStyle(close.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('tints its close button with the accent on hover', async () => {
		await setup({ open: true, closeLabel: 'Close' });
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		const close = page.getByRole('button', { name: 'Close' });
		expect(getComputedStyle(close.element()).backgroundColor).toBe('rgba(0, 0, 0, 0)');

		await userEvent.hover(close);

		expect(getComputedStyle(close.element()).backgroundColor).toBe(
			resolvedColor('color-mix(in oklch, oklch(50% 0.2 140) 10%, var(--ui-color-bg))')
		);
	});
});

describe('Dialog attributes', () => {
	it('merges a consumer class with its own and passes style and other attributes to the dialog', async () => {
		const { dialog } = await setup({
			open: true,
			class: ['confirm', { hidden: false }],
			style: 'inline-size: 20rem',
			'data-testid': 'confirm'
		});
		const element = dialog.element();

		expect([...element.classList]).toEqual(expect.arrayContaining(['dialog', 'confirm']));
		expect(element.classList).not.toContain('hidden');
		expect(element.getBoundingClientRect().width).toBe(320);
		await expect.element(dialog).toHaveAttribute('data-testid', 'confirm');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.confirm { border-radius: 0 }</style>');
		const { dialog } = await setup({ open: true, class: 'confirm' });

		expect(getComputedStyle(dialog.element()).borderTopLeftRadius).toBe('0px');
	});

	it('binds ref to the dialog', async () => {
		let ref: HTMLDialogElement | null | undefined;
		await render(Dialog, {
			heading: textSnippet('Delete file'),
			children: textSnippet(buttons),
			open: true,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('dialog').element());
	});

	it('appends a consumer aria-describedby after its description', async () => {
		addToBody('<p id="note">Shared files stay.</p>');
		const { dialog } = await setup({
			open: true,
			description: 'This cannot be undone.',
			'aria-describedby': 'note'
		});

		await expect
			.element(dialog)
			.toHaveAccessibleDescription('This cannot be undone. Shared files stay.');
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<DialogProps>[] = [
			// @ts-expect-error `aria-modal` is owned.
			{ 'aria-modal': 'false' },
			// @ts-expect-error `aria-labelledby` is owned.
			{ 'aria-labelledby': 'elsewhere' },
			// @ts-expect-error `role` is owned.
			{ role: 'alertdialog' }
		];
		const { dialog } = await setup({
			...(Object.assign({}, ...owned) as Partial<DialogProps>),
			open: true
		});

		await expect.element(dialog).toHaveAttribute('aria-modal', 'true');
		await expect.element(dialog).toHaveAccessibleName('Delete file');
		await expect.element(dialog).not.toHaveAttribute('role');
	});

	it('runs a consumer onclose before its own', async () => {
		const onclose = vi.fn();
		const { onopenchange } = await openFromOpener({ onclose });

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		expect(onclose).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onclose.mock.invocationCallOrder[0]).toBeLessThan(
			onopenchange.mock.invocationCallOrder[0]
		);
	});

	it('leaves Tab to the browser when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'Tab') event.preventDefault();
		});
		const { remove } = await openFromOpener({ onkeydown });
		await userEvent.click(remove);

		await userEvent.keyboard('{Tab}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		await expect.element(remove).toHaveFocus();
	});

	it('stays open when a consumer oncancel prevents Escape', async () => {
		const oncancel = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const { dialog, onopenchange } = await openFromOpener({ oncancel });

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => oncancel).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		await expect.element(dialog).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});
});
