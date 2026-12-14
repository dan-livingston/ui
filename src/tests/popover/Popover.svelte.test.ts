import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Popover, type PopoverProps } from '#lib';
import PopoverFixture from '../fixtures/PopoverFixture.svelte';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody, betweenButtons, roomyTarget, shadowTarget } from '../fixtures/add-to-body.js';
import { consumerHandler } from '../fixtures/consumer-handler.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { expectHeadingTokens, overrideToken } from '../fixtures/tokens.js';

type FixtureProps = ComponentProps<typeof PopoverFixture>;

async function setup(props: Partial<FixtureProps> = {}, target?: HTMLElement) {
	const onopenchange = vi.fn();
	const result = await render(PopoverFixture, { target, props: { onopenchange, ...props } });
	const button = page.getByRole('button', { name: 'Share', exact: true });
	const dialog = page.getByRole('dialog', { includeHidden: true });
	const email = page.getByRole('textbox', { name: 'Email', includeHidden: true });
	const invite = page.getByRole('button', { name: 'Invite', includeHidden: true });
	const root = () => button.element().closest<HTMLDivElement>('.popover')!;
	return { ...result, button, dialog, email, invite, root, onopenchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

/** Tabs to the button and opens the popover with Enter, focusing its first field. */
async function openByKeyboard(context: Setup) {
	await focusByTab(context.button);
	await userEvent.keyboard('{Enter}');
	await expect.element(context.email).toHaveFocus();
}

async function expectOpen(context: Setup) {
	await expect.element(context.dialog).toBeVisible();
	await expect.element(context.button).toHaveAttribute('aria-expanded', 'true');
}

async function expectClosed(context: Setup) {
	await expect.element(context.dialog).not.toBeVisible();
	await expect.element(context.button).toHaveAttribute('aria-expanded', 'false');
}

describe('Popover', () => {
	describe('structure', () => {
		it('renders a button that does not submit, marked as opening the dialog it controls', async () => {
			const context = await setup();

			expect(context.button.element().tagName).toBe('BUTTON');
			await expect.element(context.button).toHaveAttribute('type', 'button');
			await expect.element(context.button).toHaveAttribute('aria-haspopup', 'dialog');
			await expect.element(context.button).toHaveAttribute('aria-expanded', 'false');
			await expect
				.element(context.button)
				.toHaveAttribute('aria-controls', context.dialog.element().id);
			await expectClosed(context);
		});

		it('is a non-modal dialog, named after the button without a heading', async () => {
			const context = await setup();
			await context.button.click();

			await expect.element(context.dialog).not.toHaveAttribute('aria-modal');
			await expect.element(context.dialog).toHaveAccessibleName('Share');
		});

		it('names the dialog after its heading, a level 2 heading', async () => {
			const context = await setup({ withHeading: true });
			await context.button.click();

			await expect.element(context.dialog).toHaveAccessibleName('Share file');
			const heading = page.getByRole('heading', { name: 'Share file', level: 2 });
			expect(context.dialog.element().contains(heading.element())).toBe(true);
		});

		it('names the dialog after an icon-only button’s aria-label', async () => {
			await setup({ triggerText: '', 'aria-label': 'Share options' });
			await page.getByRole('button', { name: 'Share options' }).click();

			await expect.element(page.getByRole('dialog', { name: 'Share options' })).toBeVisible();
		});

		it('renders a close button only when given its label', async () => {
			const context = await setup({ closeLabel: 'Close' });
			await context.button.click();

			const close = page.getByRole('button', { name: 'Close' });
			await expect.element(close).toHaveAttribute('type', 'button');
			expect(context.dialog.element().contains(close.element())).toBe(true);
		});

		it('renders no close button without its label', async () => {
			const context = await setup();
			await context.button.click();

			await expect.element(context.invite).toBeVisible();
			await expect.element(page.getByRole('button', { name: 'Close' })).not.toBeInTheDocument();
		});
	});

	describe('opening', () => {
		it('opens below the button on a click, focusing its first tab stop', async () => {
			const context = await setup();

			await context.button.click();

			await expectOpen(context);
			await expect.element(context.email).toHaveFocus();
			expect(context.onopenchange).toHaveBeenCalledExactlyOnceWith(true);
		});

		it('opens on a click that does not focus the button', async () => {
			const context = await setup();

			// Safari on macOS doesn't focus a button it clicks.
			(context.button.element() as HTMLButtonElement).click();

			await expect.element(context.email).toHaveFocus();
		});

		it.each(['{Enter}', '[Space]'])('%s opens the popover at its first tab stop', async (key) => {
			const context = await setup();
			await focusByTab(context.button);

			await userEvent.keyboard(key);

			await expectOpen(context);
			await expect.element(context.email).toHaveFocus();
		});

		it('focuses the popover itself when it has no tab stop', async () => {
			const context = await setup({ textOnly: true });

			await context.button.click();

			await expect.element(context.dialog).toHaveFocus();
		});

		it('moves Tab from the button into the open popover', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();
			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
			await expect.element(context.button).toHaveFocus();

			await userEvent.tab();

			await expect.element(context.email).toHaveFocus();
			await expectOpen(context);
		});

		it('does not open while disabled, and leaves the tab order', async () => {
			const context = await setup({ disabled: true }, betweenButtons());

			await expect.element(context.button).toBeDisabled();
			await context.button.click({ force: true });
			await expectClosed(context);

			await page.getByRole('button', { name: 'Before' }).click();
			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});
	});

	describe('closing', () => {
		it('closes on a second click, keeping focus on the button', async () => {
			const context = await setup();
			await context.button.click();
			await expect.element(context.email).toHaveFocus();

			await context.button.click();

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
			expect(context.onopenchange.mock.calls).toEqual([[true], [false]]);
		});

		it('closes on a click that does not focus the button', async () => {
			const context = await setup();
			await context.button.click();
			await expect.element(context.email).toHaveFocus();
			const button = context.button.element() as HTMLButtonElement;
			const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

			// Safari on macOS doesn't focus a button it presses: the press must keep focus in the
			// popover, or it would move to the body and close it, and the click would open it again.
			button.dispatchEvent(press);
			button.click();

			expect(press.defaultPrevented).toBe(true);
			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('lets a press on the closed button focus it', async () => {
			const context = await setup();
			const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

			// A dispatched press has no default action of its own, so its flag shows what a real one does.
			context.button.element().dispatchEvent(press);

			expect(press.defaultPrevented).toBe(false);
		});

		it('closes with Escape, returning focus to the button', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('{Escape}');

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
			expect(context.onopenchange.mock.calls).toEqual([[true], [false]]);
		});

		it('closes with Escape from the popover itself, returning focus to the button', async () => {
			const context = await setup({ textOnly: true });
			await focusByTab(context.button);
			await userEvent.keyboard('{Enter}');
			await expect.element(context.dialog).toHaveFocus();

			await userEvent.keyboard('{Escape}');

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('closes with Escape on the button', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();
			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
			await expect.element(context.button).toHaveFocus();

			await userEvent.keyboard('{Escape}');

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('closes with its close button, returning focus to the button', async () => {
			const context = await setup({ closeLabel: 'Close' });
			await context.button.click();

			await page.getByRole('button', { name: 'Close' }).click();

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('closes when Tab leaves its last tab stop, moving on from it', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();
			await context.invite.click();

			await userEvent.tab();

			await expectClosed(context);
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('stays open when Shift+Tab moves from its first tab stop to the button', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();

			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

			await expect.element(context.button).toHaveFocus();
			await expectOpen(context);
		});

		it('stays open when the window loses focus, keeping focus inside', async () => {
			const context = await setup();
			await context.button.click();
			await expect.element(context.email).toHaveFocus();

			// A test can't send its own window to the background. Losing window focus fires focusout
			// with no related target and leaves the active element in place, as this does.
			context.email
				.element()
				.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));

			await expectOpen(context);
			await expect.element(context.email).toHaveFocus();
		});

		it('closes when focus leaves for the page, leaving it there', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();

			await page.getByRole('button', { name: 'Before' }).click();

			await expectClosed(context);
			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
		});

		it('closes on a click on a blank spot of the page, which takes no focus', async () => {
			// Above the button, clear of the popover below it.
			addToBody('<p>Outside</p>');
			const context = await setup();
			await context.button.click();

			await page.getByText('Outside').click();

			await expectClosed(context);
		});

		it('closes on a click outside while focus is elsewhere, as when opened through open', async () => {
			addToBody('<p>Outside</p>');
			const context = await setup({ open: true });
			await expectOpen(context);

			await page.getByText('Outside').click();

			await expectClosed(context);
			expect(context.onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		});

		it('stays open on a click on its own text', async () => {
			const context = await setup();
			await context.button.click();

			await page.getByText('Anyone with the link can view.').click();

			await expectOpen(context);
			await expect.element(context.dialog).toHaveFocus();
		});

		it('stays open on a click on its own text while focus is elsewhere', async () => {
			const context = await setup({ open: true, textOnly: true });

			await page.getByText('Anyone with the link can view.').click();

			await expectOpen(context);
		});

		it('stays open on a click on its own text inside a shadow root while focus is elsewhere', async () => {
			const { target } = shadowTarget();
			const context = await setup({ open: true, textOnly: true }, target);

			await page.getByText('Anyone with the link can view.').click();

			await expectOpen(context);
		});

		it('does not report closing when focus leaves the closed popover', async () => {
			const context = await setup({}, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));
			await userEvent.tab();
			await expect.element(context.button).toHaveFocus();

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			expect(context.onopenchange).not.toHaveBeenCalled();
		});

		it('keeps Escape from closing a dialog around the open popover', async () => {
			const dialog = addToBody('<dialog aria-label="Files"></dialog>') as HTMLDialogElement;
			dialog.showModal();
			const context = await setup({}, dialog);
			await context.button.click();

			await userEvent.keyboard('{Escape}');

			// The page holds a second dialog, so the popover's state is read from its button.
			await expect.element(context.button).toHaveAttribute('aria-expanded', 'false');
			await expect.element(context.button).toHaveFocus();
			expect(dialog.open).toBe(true);
		});

		it('closes only a nested popover on Escape from inside it', async () => {
			const context = await setup({ nested: true });
			await context.button.click();
			const details = page.getByRole('button', { name: 'Details' });
			await details.click();
			await expect.element(page.getByRole('dialog', { name: 'Details' })).toHaveFocus();

			await userEvent.keyboard('{Escape}');

			await expect.element(details).toHaveAttribute('aria-expanded', 'false');
			await expect.element(details).toHaveFocus();
			await expect.element(context.button).toHaveAttribute('aria-expanded', 'true');
		});

		it('leaves Escape to the page while closed', async () => {
			const dialog = addToBody('<dialog aria-label="Files"></dialog>') as HTMLDialogElement;
			dialog.showModal();
			const context = await setup({}, dialog);
			await focusByTab(context.button);

			await userEvent.keyboard('{Escape}');

			expect(dialog.open).toBe(false);
		});

		it('works inside a shadow root', async () => {
			const { shadow, target } = shadowTarget();
			const context = await setup({}, target);
			const focused = () => shadow.activeElement;

			await context.button.click();
			await expect.poll(focused).toBe(context.email.element());
			await userEvent.keyboard('{Escape}');

			await expect.poll(focused).toBe(context.button.element());
		});
	});

	describe('open', () => {
		it('opens and closes from open without reporting it or moving focus', async () => {
			const context = await setup({}, betweenButtons());
			await page.getByRole('button', { name: 'Before' }).click();

			await context.rerender({ open: true });
			await expectOpen(context);
			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();

			await context.rerender({ open: false });
			await expectClosed(context);
			expect(context.onopenchange).not.toHaveBeenCalled();
		});

		it('returns focus to the button when open closes it with focus inside', async () => {
			const context = await setup();
			await context.button.click();
			await expect.element(context.email).toHaveFocus();

			await context.rerender({ open: false });

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('writes open back through bind:open', async () => {
			let open = false;
			await render(Popover, {
				trigger: textSnippet('Share'),
				children: textSnippet('Anyone with the link can view.'),
				get open() {
					return open;
				},
				set open(value) {
					open = value;
				}
			});

			await page.getByRole('button', { name: 'Share' }).click();
			expect(open).toBe(true);
			await userEvent.keyboard('{Escape}');
			expect(open).toBe(false);
		});
	});

	describe('placement', () => {
		it('opens below the button, lined up with its start', async () => {
			const context = await setup();
			await context.button.click();

			const button = rect(context.button.element());
			const dialog = rect(context.dialog.element());
			expect(dialog.left).toBeCloseTo(button.left, 0);
			expect(dialog.top).toBeGreaterThanOrEqual(button.bottom);
		});

		it('opens on the side and at the alignment it’s given', async () => {
			const context = await setup(
				{ side: 'end', align: 'center', textOnly: true, style: '--popover-max-inline-size: 8rem' },
				roomyTarget()
			);
			await context.button.click();

			const button = rect(context.button.element());
			const dialog = rect(context.dialog.element());
			expect(dialog.left).toBeGreaterThanOrEqual(button.right);
			expect(dialog.top + dialog.height / 2).toBeCloseTo(button.top + button.height / 2, 0);
		});

		it('opens above a button near the viewport’s bottom', async () => {
			const context = await setup({ style: 'margin-block-start: calc(100vh - 3rem)' });
			await context.button.click();

			const button = rect(context.button.element());
			expect(rect(context.dialog.element()).bottom).toBeLessThanOrEqual(button.top);
		});

		it('opens from the button’s right edge, its close button on the left, in right-to-left text', async () => {
			rightToLeftPage();
			const context = await setup({
				withHeading: true,
				closeLabel: 'Close'
			});
			await context.button.click();

			const dialog = rect(context.dialog.element());
			expect(dialog.right).toBeCloseTo(rect(context.button.element()).right, 0);
			const close = rect(page.getByRole('button', { name: 'Close' }).element());
			const heading = page.getByRole('heading', { name: 'Share file' }).element();
			expect(close.left - dialog.left).toBeLessThan(dialog.right - close.right);
			// The heading's text wraps clear of the close button, on its left.
			const textStart = rect(heading).left + parseFloat(getComputedStyle(heading).paddingLeft);
			expect(textStart).toBeGreaterThanOrEqual(close.right - 1);
		});

		it('keeps its close button clear of the content when it has no heading', async () => {
			const context = await setup({ closeLabel: 'Close', textOnly: true });
			await context.button.click();

			const close = rect(page.getByRole('button', { name: 'Close' }).element());
			const text = rect(page.getByText('Anyone with the link can view.').element());
			expect(close.left).toBeGreaterThanOrEqual(text.right - 1);
		});

		it('caps its width at --popover-max-inline-size', async () => {
			const context = await setup({ style: '--popover-max-inline-size: 8rem' });
			await context.button.click();

			expect(rect(context.dialog.element()).width).toBeCloseTo(128, 0);
		});

		it('fits tall content below the button in the viewport, scrolling it', async () => {
			const paragraphs = Array.from({ length: 40 }, () => '<p>A paragraph of terms.</p>').join('');
			await render(Popover, {
				trigger: textSnippet('Terms'),
				children: textSnippet(paragraphs)
			});
			await page.getByRole('button', { name: 'Terms' }).click();

			const dialog = page.getByRole('dialog').element();
			const button = rect(page.getByRole('button', { name: 'Terms' }).element());
			expect(rect(dialog).top).toBeGreaterThanOrEqual(button.bottom);
			expect(rect(dialog).bottom).toBeLessThanOrEqual(document.documentElement.clientHeight);
			expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);
		});

		it('keeps 1rem from the viewport’s edges however wide --popover-max-inline-size lets it grow', async () => {
			const words = Array.from({ length: 80 }, () => 'link').join(' ');
			await render(Popover, {
				trigger: textSnippet('Share'),
				children: textSnippet(words),
				style: '--popover-max-inline-size: 200vw'
			});
			await page.getByRole('button', { name: 'Share' }).click();

			const viewport = document.documentElement.clientWidth;
			const dialog = rect(page.getByRole('dialog').element());
			expect(dialog.width).toBeCloseTo(viewport - 32, 0);
			expect(dialog.left).toBeGreaterThanOrEqual(0);
			expect(dialog.right).toBeLessThanOrEqual(viewport);
		});

		it('stretches the button across a root the consumer sizes', async () => {
			const context = await setup({ style: 'inline-size: 30rem' });

			expect(rect(context.button.element()).width).toBeCloseTo(480, 0);
		});
	});

	describe('look', () => {
		it('paints the popover with the color, border, radius and shadow tokens', async () => {
			overrideToken('--ui-color-bg', 'oklch(95% 0.02 250)');
			overrideToken('--ui-color-fg', 'oklch(30% 0.1 140)');
			overrideToken('--ui-radius-md', '12px');
			overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
			const context = await setup();
			await context.button.click();

			const style = getComputedStyle(context.dialog.element());
			expect(style.backgroundColor).toBe('oklch(0.95 0.02 250)');
			expect(style.color).toBe('oklch(0.3 0.1 140)');
			expect(style.borderTopLeftRadius).toBe('12px');
			expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopWidth).not.toBe('0px');
			expect(style.boxShadow).not.toBe('none');
		});

		it('keeps its edge in forced colors, where its shadow and background go', async () => {
			await forceColors();
			const context = await setup();
			await context.button.click();

			const style = getComputedStyle(context.dialog.element());
			expect(style.borderTopStyle).toBe('solid');
			expect(parseFloat(style.borderTopWidth)).toBeGreaterThan(0);
		});

		// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
		it.skipIf(server.browser === 'webkit')('draws its edge in the forced text color', async () => {
			await forceColors();
			const context = await setup();
			await context.button.click();

			expect(getComputedStyle(context.dialog.element()).borderTopColor).toBe(
				systemColors('CanvasText')[0]
			);
		});

		it('draws a focus ring in the accent color on the focused button', async () => {
			const context = await setup();
			overrideAccent();
			await focusByTab(context.button);

			expectAccentFocusRing(context.button.element());
		});

		it('draws a focus ring in the accent color on the popover itself when it takes focus', async () => {
			const context = await setup({ textOnly: true });
			await focusByTab(context.button);
			overrideAccent();

			await userEvent.keyboard('{Enter}');

			await expect.element(context.dialog).toHaveFocus();
			expectAccentFocusRing(context.dialog.element());
		});

		it('sets its heading in the heading tokens, which consumers can override', async () => {
			const context = await setup({ withHeading: true });
			await context.button.click();
			expectHeadingTokens(page.getByRole('heading', { name: 'Share file' }).element());
		});

		it('draws a focus ring in the accent color on the focused close button', async () => {
			const context = await setup({ closeLabel: 'Close', textOnly: true });
			await focusByTab(context.button);
			overrideAccent();

			// With no other tab stop in it, the popover opens with focus on its close button.
			await userEvent.keyboard('{Enter}');

			const close = page.getByRole('button', { name: 'Close' });
			await expect.element(close).toHaveFocus();
			expectAccentFocusRing(close.element());
		});

		it('tints the close button with the accent on hover', async () => {
			const context = await setup({ closeLabel: 'Close' });
			await context.button.click();
			overrideAccent();

			await expectAccentHoverTint(page.getByRole('button', { name: 'Close' }));
		});

		it('takes the surrounding font in its button and popover', async () => {
			const wrapper = fontWrapper();
			const context = await setup({}, wrapper);
			await context.button.click();

			expect(fontOf(context.button.element())).toEqual(fontOf(wrapper));
			expect(fontOf(context.dialog.element())).toEqual(fontOf(wrapper));
		});
	});
});

describe('Popover attributes', () => {
	it('merges a consumer class with its own and puts it and style on the root', async () => {
		const context = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		const root = context.root();
		expect([...root.classList]).toEqual(expect.arrayContaining(['popover', 'wide']));
		expect(root.classList).not.toContain('hidden');
		expect(getComputedStyle(root).width).toBe('480px');
		expect(context.button.element().getAttribute('style')).not.toContain('width');
	});

	it('passes other attributes to the button', async () => {
		const context = await setup({ title: 'Share this file', 'aria-describedby': 'hint' });

		await expect.element(context.button).toHaveAttribute('title', 'Share this file');
		await expect.element(context.button).toHaveAttribute('aria-describedby', 'hint');
	});

	it('names the dialog through a consumer aria-labelledby on the button', async () => {
		addToBody('<span id="share-label">Sharing options</span>');
		await setup({ triggerText: '', 'aria-labelledby': 'share-label' });
		const button = page.getByRole('button', { name: 'Sharing options' });
		await expect.element(button).toHaveAttribute('aria-labelledby', 'share-label');

		await button.click();

		await expect.element(page.getByRole('dialog')).toHaveAccessibleName('Sharing options');
	});

	it('uses a consumer id on the button, naming the dialog through it', async () => {
		const context = await setup({ id: 'share' });

		await expect.element(context.button).toHaveAttribute('id', 'share');
		await expect.element(context.dialog).toHaveAttribute('aria-labelledby', 'share');
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<PopoverProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'submit' },
			// @ts-expect-error `aria-haspopup` is owned.
			{ 'aria-haspopup': 'false' },
			// @ts-expect-error `aria-expanded` is owned.
			{ 'aria-expanded': true },
			// @ts-expect-error `aria-controls` is owned.
			{ 'aria-controls': 'elsewhere' },
			// @ts-expect-error `aria-pressed` is owned.
			{ 'aria-pressed': true },
			// @ts-expect-error `aria-disabled` is owned.
			{ 'aria-disabled': true }
		];
		const context = await setup(Object.assign({}, ...owned) as Partial<PopoverProps>);

		await expect.element(context.button).toHaveAttribute('type', 'button');
		await expect.element(context.button).toHaveAttribute('aria-haspopup', 'dialog');
		await expect.element(context.button).toHaveAttribute('aria-expanded', 'false');
		await expect
			.element(context.button)
			.toHaveAttribute('aria-controls', context.dialog.element().id);
		await expect.element(context.button).not.toHaveAttribute('aria-pressed');
		await expect.element(context.button).not.toHaveAttribute('aria-disabled');
		await expect.element(context.button).toBeEnabled();
	});

	it('binds ref to the button', async () => {
		let ref: HTMLButtonElement | null | undefined;
		await render(Popover, {
			trigger: textSnippet('Share'),
			children: textSnippet('Anyone with the link can view.'),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('button', { name: 'Share' }).element());
	});

	it('runs a consumer onclick before its own', async () => {
		// The handler runs only once the popover has rendered, by when `context` is set.
		const { handler, openWhenCalled } = consumerHandler(() => context.dialog.element());
		const context = await setup({ onclick: handler });

		await context.button.click();

		expect(handler).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(openWhenCalled).toEqual([false]);
		await expectOpen(context);
	});

	it('runs a consumer onkeydown before its own', async () => {
		// The handler runs only once the popover has rendered, by when `context` is set.
		const { handler, openWhenCalled } = consumerHandler(() => context.dialog.element());
		const context = await setup({ onkeydown: handler, open: true });
		await focusByTab(context.button);

		await userEvent.keyboard('{Escape}');

		expect(handler).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'Escape' }));
		expect(openWhenCalled).toEqual([true]);
		await expectClosed(context);
	});

	it('stays closed when a consumer onclick prevents the default', async () => {
		const onclick = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onclick });

		await context.button.click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expectClosed(context);
	});

	it('stays open when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onkeydown, open: true });
		await focusByTab(context.button);

		await userEvent.keyboard('{Escape}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'Escape' }));
		await expectOpen(context);
	});

	it('runs a consumer onmousedown', async () => {
		const onmousedown = vi.fn();
		const context = await setup({ onmousedown });

		await context.button.click();

		expect(onmousedown).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expectOpen(context);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const context = await setup({ onfocus });

		await focusByTab(context.button);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('does not submit its form when its buttons are clicked', async () => {
		const { form, onsubmit } = formOnPage();
		const context = await setup({ closeLabel: 'Close' }, form);

		await context.button.click();
		await context.invite.click();
		await page.getByRole('button', { name: 'Close' }).click();

		expect(onsubmit).not.toHaveBeenCalled();
	});
});
