import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { AlertDialog, type AlertDialogProps } from '#lib';
import AlertDialogActionFixture from '../fixtures/AlertDialogActionFixture.svelte';
import AlertDialogFixture from '../fixtures/AlertDialogFixture.svelte';
import { addToBody } from '../fixtures/add-to-body.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { isOnTop } from '../fixtures/on-top.js';
import { resolvedColor } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';
import { resizeViewport } from '../fixtures/viewport.js';

const baseProps = {
	heading: textSnippet('Delete file'),
	description: 'This cannot be undone.',
	cancelLabel: 'Keep'
};

const deleteButton = '<button type="button">Delete</button>';

async function setup(props: Partial<ComponentProps<typeof AlertDialog>> = {}) {
	const onopenchange = vi.fn();
	const opener = addToBody('<button type="button">Open</button>') as HTMLButtonElement;
	const result = await render(AlertDialog, {
		...baseProps,
		actions: textSnippet(deleteButton),
		onopenchange,
		...props
	});
	const dialog = page.getByRole('alertdialog', { name: 'Delete file' });
	const keep = page.getByRole('button', { name: 'Keep' });
	const remove = page.getByRole('button', { name: 'Delete' });
	return { ...result, dialog, keep, remove, opener, onopenchange };
}

/** Focuses the button outside the dialog, then opens the dialog as that button would. */
async function openFromOpener(props: Partial<ComponentProps<typeof AlertDialog>> = {}) {
	const result = await setup(props);
	await userEvent.click(result.opener);
	await result.rerender({ open: true });
	await expect.element(result.dialog).toBeVisible();
	return result;
}

describe('AlertDialog', () => {
	it('renders nothing visible while closed', async () => {
		await setup();

		await expect
			.element(page.getByRole('alertdialog', { name: 'Delete file', includeHidden: true }))
			.not.toBeVisible();
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Keep', includeHidden: true }))
			.not.toBeVisible();
	});

	it('opens as a modal alert dialog named by its heading', async () => {
		const { dialog } = await setup({ open: true });

		await expect.element(dialog).toBeVisible();
		expect(dialog.element().matches(':modal')).toBe(true);
		await expect.element(dialog).toHaveAttribute('aria-modal', 'true');
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Delete file' }))
			.toBeVisible();
	});

	it('shows its message and takes its accessible description from it', async () => {
		const { dialog } = await setup({ open: true });

		await expect.element(page.getByText('This cannot be undone.')).toBeVisible();
		await expect.element(dialog).toHaveAccessibleDescription('This cannot be undone.');
	});

	it('moves focus to its cancel button, ahead of the actions, when it opens', async () => {
		const { keep } = await openFromOpener();

		await expect.element(keep).toHaveFocus();
	});

	it('moves focus on opening to an action marked autofocus instead', async () => {
		await openFromOpener({
			actions: textSnippet('<button type="button" autofocus>Delete</button>')
		});

		await expect.element(page.getByRole('button', { name: 'Delete' })).toHaveFocus();
	});

	it('renders only the cancel button without actions', async () => {
		const { dialog } = await setup({ open: true, actions: undefined });

		expect(dialog.getByRole('button').all()).toHaveLength(1);
		await expect
			.element(page.getByRole('button', { name: 'Keep' }))
			.toHaveAttribute('type', 'button');
	});

	it('makes the rest of the page inert while open', async () => {
		const { opener, keep } = await openFromOpener();

		// No user action can reach an inert element, so script stands in for assistive technology trying to.
		opener.focus();

		await expect.element(keep).toHaveFocus();
		expect(isOnTop(opener)).toBe(false);
	});

	it('wraps Tab from the last button to the cancel button', async () => {
		const { keep, remove } = await openFromOpener();
		await userEvent.click(remove);

		await userEvent.keyboard('{Tab}');

		await expect.element(keep).toHaveFocus();
	});

	it('wraps Shift+Tab from the cancel button to the last button', async () => {
		const { keep, remove } = await openFromOpener();
		await expect.element(keep).toHaveFocus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(remove).toHaveFocus();
	});

	it('moves Tab between its buttons as usual', async () => {
		const { keep, remove } = await openFromOpener({
			actions: textSnippet(`<button type="button">Archive</button>${deleteButton}`)
		});

		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('button', { name: 'Archive' })).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(remove).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Shift>}{Tab}{/Shift}');
		await expect.element(keep).toHaveFocus();
	});

	it('keeps Tab on the cancel button when it is the only one', async () => {
		const { keep } = await openFromOpener({ actions: undefined });

		await userEvent.keyboard('{Tab}');
		await expect.element(keep).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(keep).toHaveFocus();
	});

	it.each(['Control', 'Alt', 'Meta'])(
		'leaves %s+Tab from the last button to the browser',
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

	it('closes from its cancel button, reports it and returns focus to where it was', async () => {
		const { dialog, keep, opener, onopenchange } = await openFromOpener();

		await userEvent.click(keep);

		await expect.element(dialog).not.toBeInTheDocument();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		await expect.poll(() => document.activeElement).toBe(opener);
	});

	it('closes on Escape, reports it and returns focus to where it was', async () => {
		const { dialog, opener, onopenchange } = await openFromOpener();

		await userEvent.keyboard('{Escape}');

		await expect.element(dialog).not.toBeInTheDocument();
		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		expect(document.activeElement).toBe(opener);
	});

	it('leaves an action open until the parent closes it, then returns focus to where it was', async () => {
		const onclick = vi.fn();
		const { dialog, remove, opener, onopenchange, rerender } = await openFromOpener();
		remove.element().addEventListener('click', onclick);

		await userEvent.click(remove);

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expect.element(dialog).toBeVisible();

		await rerender({ open: false });

		await expect.element(dialog).not.toBeInTheDocument();
		expect(document.activeElement).toBe(opener);
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('keeps focus a consumer moves once an action that removed the opener has closed it', async () => {
		await render(AlertDialogActionFixture);
		await userEvent.click(page.getByRole('button', { name: 'Delete file' }));
		await expect.element(page.getByRole('alertdialog')).toBeVisible();

		await userEvent.click(page.getByRole('button', { name: 'Delete' }));

		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		await expect.element(page.getByRole('region', { name: 'Files' })).toHaveFocus();
	});

	it.each([
		['Escape', () => userEvent.keyboard('{Escape}')],
		['its cancel button', () => userEvent.click(page.getByRole('button', { name: 'Keep' }))]
	])('keeps focus a consumer moves in onopenchange on closing from %s', async (_, closeIt) => {
		const elsewhere = addToBody('<button type="button">Elsewhere</button>') as HTMLElement;
		const { opener } = await openFromOpener({
			onopenchange: (open: boolean) => {
				if (!open) elsewhere.focus();
			}
		});

		await closeIt();

		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		await expect.poll(() => document.activeElement).toBe(elsewhere);
		expect(document.activeElement).not.toBe(opener);
	});

	it('writes the open state back through bind:open', async () => {
		let bound = true;
		await render(AlertDialog, {
			...baseProps,
			get open() {
				return bound;
			},
			set open(next) {
				bound = next;
			}
		});

		await userEvent.click(page.getByRole('button', { name: 'Keep' }));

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

	it.each([
		['ltr', (box: DOMRect, button: DOMRect) => box.right - button.right],
		['rtl', (box: DOMRect, button: DOMRect) => button.left - box.left]
	] as const)(
		'in %s, lines its buttons up at the end, the cancel button first',
		async (dir, endGap) => {
			const container = addToBody(`<div dir="${dir}"></div>`) as HTMLElement;
			await render(AlertDialog, {
				target: container,
				props: {
					...baseProps,
					actions: textSnippet(deleteButton),
					open: true
				}
			});

			const box = page.getByRole('alertdialog').element().getBoundingClientRect();
			const keep = page.getByRole('button', { name: 'Keep' }).element().getBoundingClientRect();
			const remove = page.getByRole('button', { name: 'Delete' }).element().getBoundingClientRect();

			const message = page.getByText('This cannot be undone.').element().getBoundingClientRect();

			// Inside the 1px border, by the 16px of --ui-space-4.
			expect(endGap(box, remove)).toBeCloseTo(17, 0);
			// The 8px of --ui-space-2 between the buttons, and the 16px of --ui-space-4 above them.
			expect(dir === 'ltr' ? remove.left - keep.right : keep.left - remove.right).toBeCloseTo(8, 0);
			expect(keep.top - message.bottom).toBeCloseTo(16, 0);
			expect(keep.top).toBeCloseTo(remove.top, 0);
		}
	);

	it('wraps a row of buttons too wide for it onto more lines, inside its padding', async () => {
		await render(AlertDialogFixture, {
			open: true,
			cancelLabel: 'Cancel',
			actionLabels: ['Save as draft', 'Discard changes', 'Save and publish']
		});
		const dialog = page.getByRole('alertdialog');
		const box = dialog.element().getBoundingClientRect();
		const padding = parseFloat(getComputedStyle(dialog.element()).paddingInlineStart);
		const buttons = dialog
			.getByRole('button')
			.all()
			.map((button) => button.element());
		expect(buttons).toHaveLength(4);

		for (const button of buttons) {
			const rect = button.getBoundingClientRect();
			expect(rect.left).toBeGreaterThanOrEqual(box.left + padding);
			expect(rect.right).toBeLessThanOrEqual(box.right - padding);
		}
		const tops = new Set(buttons.map((button) => button.getBoundingClientRect().top));
		expect(tops.size).toBeGreaterThan(1);
	});

	it('is 28rem wide where there is room, and keeps 1rem from the viewport edges where not', async () => {
		await resizeViewport(1280, 800);
		const { dialog } = await setup({ open: true });
		await expect.poll(() => dialog.element().getBoundingClientRect().width).toBe(448);

		await resizeViewport(300, 800);

		await expect.poll(() => dialog.element().getBoundingClientRect().left).toBeCloseTo(16, 0);
		expect(dialog.element().getBoundingClientRect().right).toBeCloseTo(300 - 16, 0);
	});

	it('keeps 1rem from the top and bottom of the viewport, scrolling a message too tall for it', async () => {
		const { dialog } = await setup({
			open: true,
			description: Array.from({ length: 200 }, () => 'This cannot be undone.').join(' ')
		});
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

	it('colors its message with the muted foreground token', async () => {
		await setup({ open: true });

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
		await render(AlertDialog, {
			target: wrapper,
			props: {
				...baseProps,
				open: true
			}
		});

		expect(fontOf(page.getByText('This cannot be undone.').element())).toEqual(fontOf(wrapper));
	});
});

describe('AlertDialog attributes', () => {
	it('merges a consumer class with its own and passes style and other attributes to the dialog', async () => {
		const { dialog } = await setup({
			open: true,
			class: ['confirm', { hidden: false }],
			style: 'inline-size: 20rem',
			'data-testid': 'confirm'
		});
		const element = dialog.element();

		expect([...element.classList]).toEqual(expect.arrayContaining(['alert-dialog', 'confirm']));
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
		await render(AlertDialog, {
			...baseProps,
			open: true,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('alertdialog').element());
	});

	it('appends a consumer aria-describedby after its message', async () => {
		addToBody('<p id="note">Shared files stay.</p>');
		const { dialog } = await setup({ open: true, 'aria-describedby': 'note' });

		await expect
			.element(dialog)
			.toHaveAccessibleDescription('This cannot be undone. Shared files stay.');
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<AlertDialogProps>[] = [
			// @ts-expect-error `aria-modal` is owned.
			{ 'aria-modal': 'false' },
			// @ts-expect-error `aria-labelledby` is owned.
			{ 'aria-labelledby': 'elsewhere' },
			// @ts-expect-error `role` is owned.
			{ role: 'dialog' }
		];
		const { dialog } = await setup({
			...(Object.assign({}, ...owned) as Partial<AlertDialogProps>),
			open: true
		});

		await expect.element(dialog).toHaveAttribute('aria-modal', 'true');
		await expect.element(dialog).toHaveAccessibleName('Delete file');
		await expect.element(dialog).toHaveAttribute('role', 'alertdialog');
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
