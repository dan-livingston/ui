import { createRawSnippet, flushSync } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createToaster, Dialog, Toast, type Toaster, type ToastItem, type ToastProps } from '#lib';
import ToastFixture from '../fixtures/ToastFixture.svelte';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody, shadowTarget } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { expectFocus, focusByTab, loseWindowFocus } from '../fixtures/focus.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { isOnTop } from '../fixtures/on-top.js';
import { expectMinimumTarget, rect } from '../fixtures/rect.js';
import { strokeLength } from '../fixtures/svg.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';
import { resizeViewport } from '../fixtures/viewport.js';
import { advanceableTimers } from '../fixtures/timers.js';
import { archived, saved, sent, toned } from '../fixtures/toasts.js';

type Props = Partial<Omit<ToastProps, 'toast'>> & { withToast?: boolean; copies?: number };

/**
 * Renders toasts that stay until dismissed, unless `props` says otherwise, below a button named
 * Elsewhere. It clicks that button first: that focuses the page and moves the pointer off the
 * corner where the toasts render, where the last test may have left it. With a `toaster`, Toast's
 * `toasts` are bound to the toaster's, as `bind:toasts={toaster.toasts}` does.
 */
async function setup(
	props: Props = {},
	{ inShadowRoot = false, toaster }: { inShadowRoot?: boolean; toaster?: Toaster } = {}
) {
	const elsewhere = addToBody('<button type="button">Elsewhere</button>') as HTMLButtonElement;
	await userEvent.click(elsewhere);
	const target = inShadowRoot ? shadowTarget().target : undefined;
	const ondismiss = vi.fn();
	let local: ToastItem[] = $state(props.toasts ?? [saved]);
	const store = toaster ?? {
		get toasts() {
			return local;
		},
		set toasts(value: ToastItem[]) {
			local = value;
		}
	};
	const result = await render(ToastFixture, {
		target,
		props: {
			label: 'Notifications',
			dismissLabel: 'Dismiss',
			duration: Infinity,
			ondismiss,
			...props,
			get toasts() {
				return store.toasts;
			},
			set toasts(value: ToastItem[] | undefined) {
				store.toasts = value ?? [];
			}
		}
	});
	const region = page.getByRole('region', { name: 'Notifications' });
	const list = region.getByRole('list');
	return {
		...result,
		region,
		list,
		items: () => list.getByRole('listitem').all(),
		dismissButtons: () => region.getByRole('button', { name: 'Dismiss' }).all(),
		elsewhere,
		ondismiss,
		toasts: () => store.toasts,
		/** Shows `items` in place of the toasts, as a consumer adding one would. */
		show: async (...items: ToastItem[]) => {
			store.toasts = items;
			await expect.poll(() => list.getByRole('listitem').all()).toHaveLength(items.length);
		}
	};
}

/** Reports the page as hidden, as when its tab is in the background, until the test finishes. */
function hidePage() {
	// The tests can't put their own tab in the background, so this stands in for the browser's report.
	Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
	document.dispatchEvent(new Event('visibilitychange'));
	onTestFinished(showPage);
}

function showPage() {
	delete (document as { hidden?: boolean }).hidden;
	document.dispatchEvent(new Event('visibilitychange'));
}

/** The icon beside a toast's message, which only a toned toast has. */
const toneIcon = (item: Element) => item.querySelector<SVGSVGElement>(':scope > svg');
const messageOf = (item: Element) => item.querySelector('.message')!;

/** Fakes the timers a toast's time runs on until the test finishes, returning a way to advance them. */
const toastTimers = () => advanceableTimers(['setTimeout', 'clearTimeout', 'Date']);

describe('Toast', () => {
	it('is a region named by its label, holding each toast in a list', async () => {
		const { region, list, items } = await setup({ toasts: [saved, sent] });

		await expect.element(region).toBeVisible();
		await expect.element(list).toBeInTheDocument();
		expect(items().map((item) => item.element().textContent?.trim())).toEqual([
			'Draft saved.',
			'Message sent.'
		]);
	});

	it('announces toasts politely, through a live list already on the page', async () => {
		const { list, show } = await setup({ toasts: [] });
		const element = list.element();
		await expect.element(list).toHaveAttribute('aria-live', 'polite');

		await show(saved);

		await expect.element(list.getByRole('listitem')).toHaveTextContent('Draft saved.');
		expect(list.element()).toBe(element);
	});

	it('leaves focus where it was when a toast appears', async () => {
		const { show, elsewhere, list } = await setup({ toasts: [] });
		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();

		await show(saved);

		await expect.element(list.getByRole('listitem')).toBeVisible();
		expect(document.activeElement).toBe(elsewhere);
	});

	it('takes no room while it holds no toasts', async () => {
		const { region } = await setup({ toasts: [] });

		expect(rect(region.element()).height).toBe(0);
	});

	it('dismisses a toast once its time runs out, reporting it and writing it out of toasts', async () => {
		const { items, ondismiss, toasts } = await setup({ toasts: [saved], duration: 200 });
		expect(items()).toHaveLength(1);

		await expect.poll(items).toHaveLength(0);

		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(saved);
		expect(toasts()).toEqual([]);
	});

	it('waits 5 seconds by default', async () => {
		const advance = toastTimers();
		const { items } = await setup({ toasts: [saved], duration: undefined });

		advance(4999);
		expect(items()).toHaveLength(1);

		advance(1);
		await expect.poll(items).toHaveLength(0);
	});

	it('lets a toast set its own time, in place of the duration', async () => {
		const quick: ToastItem = { ...sent, duration: 200 };
		const { items, ondismiss } = await setup({ toasts: [saved, quick], duration: Infinity });

		await expect.poll(items).toHaveLength(1);

		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(quick);
		await expect.element(items()[0]).toHaveTextContent('Draft saved.');
	});

	it('times a toast added later from when it appears', async () => {
		const advance = toastTimers();
		const { items, show, ondismiss } = await setup({ toasts: [], duration: 400 });
		advance(300);

		await show(saved);
		advance(399);

		expect(items()).toHaveLength(1);
		advance(1);
		await expect.poll(items).toHaveLength(0);
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(saved);
	});

	it('keeps timing a shown toast from when it appeared when toasts are rebuilt with equal items', async () => {
		const advance = toastTimers();
		const { items, show, ondismiss } = await setup({ toasts: [saved], duration: 1000 });
		advance(600);

		await show({ ...saved }, { ...sent });
		advance(400);

		await expect.poll(items).toHaveLength(1);
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(saved);
	});

	it('times a toast again from the start when its id shows another message', async () => {
		const advance = toastTimers();
		const { items, show, ondismiss } = await setup({ toasts: [saved], duration: 1000 });
		advance(600);

		await show({ ...saved, message: 'Draft saved again.' });
		advance(999);
		expect(items()).toHaveLength(1);
		advance(1);

		await expect.poll(items).toHaveLength(0);
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith({ ...saved, message: 'Draft saved again.' });
	});

	it('times a toned toast by the duration every toast shares', async () => {
		const advance = toastTimers();
		const { items } = await setup({ toasts: [toned[1], toned[3]], duration: 400 });

		advance(399);
		expect(items()).toHaveLength(2);
		advance(1);

		await expect.poll(items).toHaveLength(0);
	});

	it('keeps a toast with an infinite time until it is dismissed', async () => {
		const advance = toastTimers();
		const { items, ondismiss } = await setup({
			toasts: [{ ...saved, duration: Infinity }],
			duration: 200
		});

		advance(10_000);

		expect(items()).toHaveLength(1);
		expect(ondismiss).not.toHaveBeenCalled();
	});

	it('stops the time while the pointer is over the region, and carries on once it leaves', async () => {
		const advance = toastTimers();
		const kept = { ...saved, duration: Infinity };
		const { items, elsewhere, show, ondismiss } = await setup({ toasts: [kept], duration: 300 });
		await userEvent.hover(items()[0]);

		await show(kept, sent);
		advance(500);
		expect(items()).toHaveLength(2);

		await userEvent.hover(elsewhere);
		advance(300);
		await expect.poll(items).toHaveLength(1);
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(sent);
	});

	it('stops the time while focus is in the region, and carries on once it leaves', async () => {
		const advance = toastTimers();
		const kept = { ...saved, duration: Infinity };
		const { items, dismissButtons, elsewhere, show } = await setup({
			toasts: [kept],
			duration: 300
		});
		await focusByTab(dismissButtons()[0]);

		await show(kept, sent);
		advance(500);
		expect(items()).toHaveLength(2);

		await userEvent.click(elsewhere);
		advance(300);
		await expect.poll(items).toHaveLength(1);
	});

	it('keeps the time stopped when the window loses focus', async () => {
		const advance = toastTimers();
		const { items, dismissButtons } = await setup({ duration: 300 });
		await focusByTab(dismissButtons()[0]);

		await loseWindowFocus();
		advance(500);

		expect(items()).toHaveLength(1);
	});

	it('stops the time while the page is hidden, and carries on once it shows', async () => {
		const advance = toastTimers();
		const { items } = await setup({ toasts: [saved], duration: 400 });
		advance(100);

		hidePage();
		advance(600);
		expect(items()).toHaveLength(1);

		showPage();
		advance(299);
		expect(items()).toHaveLength(1);
		advance(1);
		await expect.poll(items).toHaveLength(0);
	});

	it('starts a toast added while the time is stopped only once it carries on', async () => {
		const advance = toastTimers();
		const kept = { ...saved, duration: Infinity };
		const { items, show, elsewhere } = await setup({ toasts: [kept], duration: 300 });
		await userEvent.hover(items()[0]);
		hidePage();

		await show(kept, sent);
		advance(500);
		expect(items()).toHaveLength(2);

		showPage();
		await userEvent.hover(elsewhere);
		advance(300);
		await expect.poll(items).toHaveLength(1);
		await expect.element(items()[0]).toHaveTextContent('Draft saved.');
	});

	it('renders a dismiss button in each toast, named by its label', async () => {
		const { dismissButtons } = await setup({ toasts: [saved, sent] });

		expect(dismissButtons()).toHaveLength(2);
		const button = dismissButtons()[0];
		await expect.element(button).toHaveAttribute('type', 'button');
		expect(button.element().querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
	});

	it('dismisses a toast from its button, reporting it once it is out of toasts', async () => {
		let shownWhenReported: ToastItem[] | undefined;
		let current = (): ToastItem[] => [];
		const ondismiss = vi.fn(() => {
			shownWhenReported = current();
		});
		const { items, dismissButtons, toasts } = await setup({ toasts: [saved, sent], ondismiss });
		current = toasts;

		await userEvent.click(dismissButtons()[0]);

		expect(items()).toHaveLength(1);
		await expect.element(items()[0]).toHaveTextContent('Message sent.');
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(saved);
		expect(shownWhenReported).toEqual([sent]);
		expect(toasts()).toEqual([sent]);
	});

	it('dismisses the toast holding focus on Escape', async () => {
		const { items, dismissButtons, ondismiss, toasts } = await setup({ toasts: [saved, sent] });
		await focusByTab(dismissButtons()[0]);
		await userEvent.tab();
		await expect.element(dismissButtons()[1]).toHaveFocus();
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Escape}');

		expect(allowed()).toBe(false);
		expect(items()).toHaveLength(1);
		await expect.element(items()[0]).toHaveTextContent('Draft saved.');
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(sent);
		expect(toasts()).toEqual([saved]);
	});

	it('moves focus to the next toast when the focused one is dismissed', async () => {
		const { dismissButtons } = await setup({ toasts: [saved, sent, archived] });
		await focusByTab(dismissButtons()[0]);

		await userEvent.keyboard('{Escape}');

		expect(dismissButtons()).toHaveLength(2);
		await expect.element(dismissButtons()[0]).toHaveFocus();
		expect(dismissButtons()[0].element().closest('li')?.textContent).toContain('Message sent.');
	});

	it('moves focus to the toast before when the last one is dismissed', async () => {
		const { dismissButtons } = await setup({ toasts: [saved, sent] });
		await userEvent.click(dismissButtons()[1]);

		expect(dismissButtons()).toHaveLength(1);
		await expect.element(dismissButtons()[0]).toHaveFocus();
	});

	it('moves focus to the list when the focused toast goes with both its neighbours', async () => {
		const last: ToastItem = { id: 'last', message: 'Settings updated.' };
		const { list, dismissButtons, show } = await setup({ toasts: [saved, sent, archived, last] });
		await focusByTab(dismissButtons()[0]);
		await userEvent.tab();
		await expect.element(dismissButtons()[1]).toHaveFocus();

		await show(last);

		await expect.element(list).toHaveFocus();
	});

	it('returns focus to where it was before the region once the last toast is dismissed', async () => {
		const { dismissButtons, region, elsewhere } = await setup({ toasts: [saved] });
		await focusByTab(dismissButtons()[0]);

		await userEvent.keyboard('{Escape}');

		await expect.element(region.getByRole('listitem')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
		expect(document.activeElement).toBe(elsewhere);
	});

	it('returns focus to where it was before the region once toasts are dismissed one after another', async () => {
		const { dismissButtons, region, elsewhere } = await setup({ toasts: [saved, sent] });
		await focusByTab(dismissButtons()[0]);

		await userEvent.keyboard('{Escape}');
		await expect.element(dismissButtons()[0]).toHaveFocus();
		await userEvent.keyboard('{Escape}');

		await expect.element(region.getByRole('listitem')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
		expect(document.activeElement).toBe(elsewhere);
	});

	describe('inside a shadow root', () => {
		it('moves focus to the next toast when the focused one is dismissed', async () => {
			const { dismissButtons } = await setup({ toasts: [saved, sent] }, { inShadowRoot: true });
			await focusByTab(dismissButtons()[0]);

			await userEvent.keyboard('{Escape}');

			expect(dismissButtons()).toHaveLength(1);
			await expectFocus(dismissButtons()[0]);
		});

		it('keeps the time stopped once focus moves on to the next toast', async () => {
			const advance = toastTimers();
			const kept = { ...saved, duration: Infinity };
			const { items, dismissButtons } = await setup(
				{ toasts: [kept, sent], duration: 300 },
				{ inShadowRoot: true }
			);
			await focusByTab(dismissButtons()[0]);

			await userEvent.keyboard('{Escape}');
			advance(500);

			expect(items()).toHaveLength(1);
			await expectFocus(dismissButtons()[0]);
		});

		it('returns focus to where it was once the list holding focus is emptied', async () => {
			const last: ToastItem = { id: 'last', message: 'Settings updated.' };
			const { list, dismissButtons, show, elsewhere } = await setup(
				{ toasts: [saved, sent, archived, last] },
				{ inShadowRoot: true }
			);
			await focusByTab(dismissButtons()[0]);
			await userEvent.tab();
			await show(last);
			await expectFocus(list);

			await show();

			await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
			expect(document.activeElement).toBe(elsewhere);
		});
	});

	it('times new toasts again once the focused toast is dismissed and focus returns', async () => {
		const { items, dismissButtons, show } = await setup({ toasts: [saved], duration: 300 });
		await focusByTab(dismissButtons()[0]);
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();

		await show(sent);

		await expect.poll(items).toHaveLength(0);
	});

	it('leaves focus on its toast when another toast arrives or goes', async () => {
		const { dismissButtons, show } = await setup({ toasts: [saved, sent] });
		await focusByTab(dismissButtons()[0]);

		await show(saved, sent, archived);
		await expect.element(dismissButtons()[0]).toHaveFocus();

		await show(saved, archived);
		await expect.element(dismissButtons()[0]).toHaveFocus();
	});

	it('moves focus to the next toast when the consumer removes the focused one', async () => {
		const { dismissButtons, show } = await setup({ toasts: [saved, sent] });
		await focusByTab(dismissButtons()[0]);

		await show(sent);

		await expect.element(dismissButtons()[0]).toHaveFocus();
	});

	it('returns focus and times new toasts again once the consumer removes the last, focused one', async () => {
		const { items, dismissButtons, show, elsewhere } = await setup({
			toasts: [{ ...saved, duration: Infinity }],
			duration: 300
		});
		await focusByTab(dismissButtons()[0]);

		await show();

		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
		expect(document.activeElement).toBe(elsewhere);
		await show(sent);
		await expect.poll(items).toHaveLength(0);
	});

	it('leaves Escape alone while focus is outside the region', async () => {
		const { items, ondismiss } = await setup({ toasts: [saved] });
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Escape}');

		expect(allowed()).toBe(true);
		expect(items()).toHaveLength(1);
		expect(ondismiss).not.toHaveBeenCalled();
	});

	it('dismisses the newest toast on Escape while the list holds focus, then returns focus', async () => {
		const { items, list, ondismiss, elsewhere } = await setup({
			toasts: [saved, sent]
		});
		await userEvent.keyboard('{F8}');
		await expect.element(list).toHaveFocus();

		await userEvent.keyboard('{Escape}');

		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(sent);
		expect(items()).toHaveLength(1);
		await expect.element(list).toHaveFocus();

		await userEvent.keyboard('{Escape}');

		expect(ondismiss.mock.calls).toEqual([[sent], [saved]]);
		await expect.poll(items).toHaveLength(0);
		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
		expect(document.activeElement).toBe(elsewhere);
	});

	it('moves focus to the list on F8, from where Tab reaches the toasts', async () => {
		const { list, dismissButtons } = await setup({ toasts: [saved, sent] });

		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{F8}');

		expect(allowed()).toBe(false);
		await expect.element(list).toHaveFocus();
		await userEvent.tab();
		await expect.element(dismissButtons()[0]).toHaveFocus();
	});

	it('moves F8 to the first of several regions only', async () => {
		await setup({ toasts: [saved], copies: 2 });
		const lists = page.getByRole('list').all();
		expect(lists).toHaveLength(2);

		await userEvent.keyboard('{F8}');

		await expect.element(lists[0]).toHaveFocus();
	});

	it('leaves F8 to the page while it holds no toasts', async () => {
		await setup({ toasts: [] });
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{F8}');

		expect(allowed()).toBe(true);
		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
	});

	it('is inert while a modal dialog is open, so F8 leaves focus in the dialog', async () => {
		const { list } = await setup({ toasts: [saved] });
		await render(Dialog, {
			heading: textSnippet('Edit profile'),
			children: textSnippet('<button type="button">Save</button>'),
			open: true
		});
		const save = page.getByRole('button', { name: 'Save' });
		await expect.element(save).toHaveFocus();

		await userEvent.keyboard('{F8}');

		await expect.element(list).not.toHaveFocus();
		await expect.element(save).toHaveFocus();
	});

	it.each(['Shift', 'Alt', 'Control', 'Meta'])('leaves %s+F8 to the page', async (modifier) => {
		const { list } = await setup({ toasts: [saved] });

		await userEvent.keyboard(`{${modifier}>}{F8}{/${modifier}}`);

		await expect.element(list).not.toHaveFocus();
		await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
	});

	it('keeps the list out of the tab order', async () => {
		const { list, dismissButtons } = await setup({ toasts: [saved] });

		await focusByTab(dismissButtons()[0]);
		expect(list.element().tabIndex).toBe(-1);
	});

	it('times nothing while the page is hidden as it mounts, until it shows', async () => {
		const advance = toastTimers();
		hidePage();
		const { items } = await setup({ toasts: [saved], duration: 400 });

		advance(600);
		expect(items()).toHaveLength(1);

		showPage();
		advance(399);
		expect(items()).toHaveLength(1);
		advance(1);
		await expect.poll(items).toHaveLength(0);
	});

	it('stops timing its toasts once it is unmounted', async () => {
		const advance = toastTimers();
		const { unmount, ondismiss } = await setup({ toasts: [saved], duration: 200 });

		await unmount();
		advance(400);

		expect(ondismiss).not.toHaveBeenCalled();
	});

	it('ignores dismiss for a toast that is already gone', async () => {
		const dismissers = new Map<string, () => void>();
		const toast = createRawSnippet((item: () => ToastItem, dismiss: () => () => void) => ({
			render: () => `<span>${item().message}</span>`,
			setup: () => {
				dismissers.set(item().id, dismiss());
			}
		}));
		const ondismiss = vi.fn();
		let toasts: ToastItem[] = $state([saved, sent]);
		await render(Toast, {
			label: 'Notifications',
			dismissLabel: 'Dismiss',
			duration: Infinity,
			toast,
			ondismiss,
			get toasts() {
				return toasts;
			},
			set toasts(value: ToastItem[] | undefined) {
				toasts = value ?? [];
			}
		});
		const dismissSaved = dismissers.get('saved')!;

		toasts = [sent];
		await expect.poll(() => page.getByRole('listitem').all()).toHaveLength(1);
		dismissSaved();

		expect(toasts).toEqual([sent]);
		expect(ondismiss).not.toHaveBeenCalled();
	});

	it('renders each toast through the toast snippet, which can dismiss it', async () => {
		const { list, items, ondismiss, toasts } = await setup({
			toasts: [saved, sent],
			withToast: true
		});
		await expect.element(list.getByRole('strong').first()).toHaveTextContent('Draft saved.');

		await userEvent.click(list.getByRole('button', { name: 'Undo' }).first());

		expect(items()).toHaveLength(1);
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(saved);
		expect(toasts()).toEqual([sent]);
	});

	it('shows above the page, even above an element stacked over everything', async () => {
		const { items } = await setup({ toasts: [saved] });
		addToBody(
			'<div style="position: fixed; inset: 0; z-index: 2147483647; background: white"></div>'
		);

		expect(isOnTop(messageOf(items()[0].element()))).toBe(true);
	});

	it.each([
		['ltr', (region: DOMRect) => document.documentElement.clientWidth - region.right],
		['rtl', (region: DOMRect) => region.left]
	] as const)('in %s, sits 1rem from the viewport’s bottom and end edges', async (dir, endGap) => {
		if (dir === 'rtl') rightToLeftPage();
		const { region } = await setup({ toasts: [saved] });

		const box = rect(region.element());
		expect(endGap(box)).toBeCloseTo(16, 0);
		expect(document.documentElement.clientHeight - box.bottom).toBeCloseTo(16, 0);
	});

	it.each([
		['ltr', (toast: DOMRect, button: DOMRect) => toast.right - button.right],
		['rtl', (toast: DOMRect, button: DOMRect) => button.left - toast.left]
	] as const)('in %s, puts the dismiss button at the toast’s end', async (dir, endGap) => {
		if (dir === 'rtl') rightToLeftPage();
		const { items, dismissButtons } = await setup({ toasts: [saved] });

		const toast = rect(items()[0].element());
		const button = rect(dismissButtons()[0].element());
		const message = rect(messageOf(items()[0].element()));
		// Inside the 1px border, by the 16px of --ui-space-4, less the 8px the button reaches out.
		expect(endGap(toast, button)).toBeCloseTo(9, 0);
		if (dir === 'ltr') expect(message.right).toBeLessThanOrEqual(button.left);
		else expect(message.left).toBeGreaterThanOrEqual(button.right);
	});

	it('gives the dismiss button a target at least 24px square', async () => {
		const { dismissButtons } = await setup({ toasts: [saved] });

		expectMinimumTarget(dismissButtons()[0].element());
	});

	it('wraps a long unbroken message inside the toast, beside its dismiss button', async () => {
		const { region, items, dismissButtons } = await setup({
			toasts: [{ id: 'long', message: 'x'.repeat(200) }]
		});

		const toast = rect(items()[0].element());
		const button = rect(dismissButtons()[0].element());
		const message = rect(messageOf(items()[0].element()));
		expect(toast.width).toBeLessThanOrEqual(rect(region.element()).width);
		expect(toast.right - button.right).toBeCloseTo(9, 0);
		expect(message.right).toBeLessThanOrEqual(button.left);
		expect(message.height).toBeGreaterThan(button.height);
	});

	it('is 24rem wide where there is room, and keeps 1rem from both edges where not', async () => {
		await resizeViewport(1280, 800);
		const { region } = await setup({ toasts: [saved] });
		await expect.poll(() => rect(region.element()).width).toBe(384);

		await resizeViewport(300, 800);

		await expect.poll(() => rect(region.element()).width).toBe(300 - 32);
		expect(rect(region.element()).left).toBeCloseTo(16, 0);
	});

	it('styles each toast with the design tokens, which consumers can override', async () => {
		overrideToken('--ui-color-border', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-bg', 'oklch(95% 0.02 90)');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');
		overrideToken('--ui-radius-md', '12px');
		overrideToken('--ui-space-3', '13px');
		overrideToken('--ui-space-4', '17px');
		const { items } = await setup({ toasts: [saved] });

		const style = getComputedStyle(items()[0].element());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopColor).toBe('oklch(0.5 0.2 140)');
		expect(style.backgroundColor).toBe('oklch(0.95 0.02 90)');
		expect(style.color).toBe('oklch(0.3 0.1 30)');
		expect(style.borderTopLeftRadius).toBe('12px');
		expect([style.paddingTop, style.paddingLeft]).toEqual(['13px', '17px']);
		expect(style.boxShadow).not.toBe('none');
	});

	it('draws a focus ring on the list in the accent color when F8 focuses it', async () => {
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		const { list } = await setup({ toasts: [saved] });

		await userEvent.keyboard('{F8}');

		const style = getComputedStyle(list.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('draws a focus ring on a dismiss button in the accent color for keyboard focus', async () => {
		overrideAccent();
		const { dismissButtons } = await setup({ toasts: [saved] });

		await userEvent.keyboard('{F8}');
		await userEvent.tab();

		expectAccentFocusRing(dismissButtons()[0].element());
	});

	it('tints a dismiss button with the accent on hover', async () => {
		overrideAccent();
		const { dismissButtons } = await setup({ toasts: [saved] });

		await expectAccentHoverTint(dismissButtons()[0]);
	});

	it('draws each toast’s border in the system text color in forced colors mode', async () => {
		await forceColors();
		const { items } = await setup({ toasts: [saved] });

		const [canvasText] = systemColors('CanvasText');
		const style = getComputedStyle(items()[0].element());
		expect(style.borderTopStyle).toBe('solid');
		expect(parseFloat(style.borderTopWidth)).toBeGreaterThan(0);
		expect(style.borderTopColor).toBe(canvasText);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Toast, {
			target: wrapper,
			props: {
				label: 'Notifications',
				dismissLabel: 'Dismiss',
				toasts: [saved],
				duration: Infinity
			}
		});

		expect(fontOf(page.getByRole('listitem').element())).toEqual(fontOf(wrapper));
	});
});

describe('Toast variants', () => {
	it('marks each toast with its variant, neutral unless set', async () => {
		const { items } = await setup({ toasts: [saved, ...toned.slice(1)] });

		expect(items().map((item) => item.element().getAttribute('data-variant'))).toEqual([
			'neutral',
			'success',
			'warning',
			'danger'
		]);
	});

	it('shows a hidden icon of its own before the message of each tone but neutral', async () => {
		const { items } = await setup({ toasts: toned });
		const [neutral, ...tones] = items().map((item) => item.element());

		expect(toneIcon(neutral)).toBeNull();
		const icons = tones.map((item) => toneIcon(item)!);
		for (const [index, icon] of icons.entries()) {
			expect(icon.getAttribute('aria-hidden')).toBe('true');
			expect(icon.nextElementSibling).toBe(messageOf(tones[index]));
			expect(strokeLength(icon)).toBeGreaterThan(0);
		}
		expect(new Set(icons.map((icon) => icon.innerHTML)).size).toBe(3);
	});

	it('announces every tone through the one polite live list', async () => {
		const { list, show } = await setup({ toasts: [] });

		await show(...toned);

		expect(list.element().getAttribute('aria-live')).toBe('polite');
		expect(
			list.element().querySelectorAll('[aria-live], [role="alert"], [role="status"]')
		).toHaveLength(0);
	});

	it.each([
		['success', '--ui-color-success'],
		['warning', '--ui-color-warning'],
		['danger', '--ui-color-danger']
	] as const)(
		'draws a %s toast’s start edge and icon in its token, which consumers can override',
		async (variant, token) => {
			overrideToken(token, 'oklch(50% 0.2 140)');
			overrideToken('--ui-color-border', 'oklch(60% 0.05 300)');
			const { items } = await setup({ toasts: toned });
			const item = items().find((each) => each.element().getAttribute('data-variant') === variant)!;

			const style = getComputedStyle(item.element());
			expect(style.borderLeftStyle).toBe('solid');
			expect(style.borderLeftWidth).toBe('4px');
			expect(style.borderLeftColor).toBe('oklch(0.5 0.2 140)');
			expect([style.borderRightWidth, style.borderRightColor]).toEqual([
				'1px',
				'oklch(0.6 0.05 300)'
			]);
			expect(getComputedStyle(toneIcon(item.element())!).stroke).toBe('oklch(0.5 0.2 140)');
		}
	);

	it('keeps a neutral toast’s look, with no edge of its own', async () => {
		overrideToken('--ui-color-border', 'oklch(60% 0.05 300)');
		const { items } = await setup({ toasts: [toned[0]] });

		const style = getComputedStyle(items()[0].element());
		expect([style.borderLeftWidth, style.borderLeftColor]).toEqual(['1px', 'oklch(0.6 0.05 300)']);
		expect(style.paddingLeft).toBe('16px');
	});

	it.each(['ltr', 'rtl'] as const)(
		'in %s, puts the edge and icon at the start, the content level with a neutral toast’s',
		async (dir) => {
			if (dir === 'rtl') rightToLeftPage();
			const { items } = await setup({
				toasts: [toned[0], { ...toned[1], message: 'A payment received.' }]
			});
			const [neutral, success] = items().map((item) => item.element());
			const style = getComputedStyle(success);
			const start = (box: DOMRect) => (dir === 'ltr' ? box.left : box.right);

			expect(dir === 'ltr' ? style.borderLeftWidth : style.borderRightWidth).toBe('4px');
			expect(dir === 'ltr' ? style.borderRightWidth : style.borderLeftWidth).toBe('1px');
			expect(start(rect(toneIcon(success)!))).toBeCloseTo(start(rect(messageOf(neutral))), 0);
			const icon = rect(toneIcon(success)!);
			const message = rect(messageOf(success));
			if (dir === 'ltr') expect(icon.right).toBeLessThanOrEqual(message.left);
			else expect(icon.left).toBeGreaterThanOrEqual(message.right);
		}
	);

	it('centres the icon on the message’s first line', async () => {
		const { items } = await setup({
			toasts: [{ id: 'long', message: 'x'.repeat(200), variant: 'warning' }],
			style: 'line-height: 24px'
		});
		const item = items()[0].element();

		const icon = rect(toneIcon(item)!);
		const message = rect(messageOf(item));
		expect(message.height).toBeGreaterThan(48);
		expect(icon.top + icon.height / 2).toBeCloseTo(message.top + 12, 0);
	});

	it('keeps the edge and icon beside the toast snippet, which can read the variant', async () => {
		const { list, items } = await setup({ toasts: [toned[3]], withToast: true });

		await expect.element(list.getByRole('strong')).toHaveAttribute('data-tone', 'danger');
		const item = items()[0].element();
		expect(toneIcon(item)).not.toBeNull();
		expect(getComputedStyle(item).borderLeftWidth).toBe('4px');
	});

	it('draws the edge in the system text color, still thick, in forced colors mode', async () => {
		await forceColors();
		const { items } = await setup({ toasts: [toned[2]] });

		const [canvasText] = systemColors('CanvasText');
		const style = getComputedStyle(items()[0].element());
		expect(style.borderLeftStyle).toBe('solid');
		expect(style.borderLeftWidth).toBe('4px');
		expect(style.borderLeftColor).toBe(canvasText);
		expect(getComputedStyle(toneIcon(items()[0].element())!).stroke).toBe(canvasText);
	});
});

describe('Toast with a toaster', () => {
	/** Renders a Toast bound to a new toaster's toasts. */
	async function setupToaster(props: Props = {}) {
		const toaster = createToaster();
		return { toaster, ...(await setup(props, { toaster })) };
	}

	it('shows each toast the toaster shows, in its variant', async () => {
		const { toaster, items } = await setupToaster({ duration: Infinity });

		toaster.show('Draft saved.');
		toaster.danger('Upload failed.');

		await expect.poll(items).toHaveLength(2);
		expect(items().map((item) => item.element().getAttribute('data-variant'))).toEqual([
			'neutral',
			'danger'
		]);
		await expect.element(items()[1]).toHaveTextContent('Upload failed.');
	});

	it('replaces a toast in place, updating its text in the live list, and times it again', async () => {
		const advance = toastTimers();
		const { toaster, list, items, ondismiss } = await setupToaster({ duration: 1000 });
		toaster.show('Draft saved.', { duration: Infinity });
		const id = toaster.show('Saving…', { duration: Infinity });
		toaster.show('Message sent.', { duration: Infinity });
		await expect.poll(items).toHaveLength(3);
		const shown = items()[1].element();
		advance(5000);

		toaster.success('Saved.', { id, duration: 300 });
		// Synchronously, so nothing that awaits moves the faked time on before the exact end below.
		flushSync();

		const replaced = list.getByRole('listitem').nth(1);
		expect(replaced.element()).toBe(shown);
		expect(shown.textContent).toContain('Saved.');
		expect(shown.getAttribute('data-variant')).toBe('success');
		advance(299);
		expect(items()).toHaveLength(3);
		advance(1);
		await expect.poll(items).toHaveLength(2);
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ id, message: 'Saved.' })
		);
		expect(toaster.toasts.map((toast) => toast.message)).toEqual(['Draft saved.', 'Message sent.']);
	});

	it('writes a dismissed toast out of the toaster, reporting it', async () => {
		const { toaster, items, ondismiss } = await setupToaster({ duration: Infinity });
		toaster.warning('Storage almost full.');
		await expect.poll(items).toHaveLength(1);

		await userEvent.click(page.getByRole('button', { name: 'Dismiss' }));

		expect(toaster.toasts).toEqual([]);
		expect(ondismiss).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ message: 'Storage almost full.', variant: 'warning' })
		);
	});

	it('removes toasts the toaster dismisses or clears without reporting them', async () => {
		const { toaster, items, ondismiss } = await setupToaster({ duration: Infinity });
		const first = toaster.show('Draft saved.');
		toaster.show('Message sent.');
		toaster.show('Conversation archived.');
		await expect.poll(items).toHaveLength(3);

		toaster.dismiss(first);
		await expect.poll(items).toHaveLength(2);
		toaster.clear();
		await expect.poll(items).toHaveLength(0);

		expect(ondismiss).not.toHaveBeenCalled();
	});
});

describe('Toast attributes', () => {
	it('merges a consumer class with its own and passes style and other attributes to the region', async () => {
		const { region } = await setup({
			class: ['top', { hidden: false }],
			style: 'inline-size: 20rem',
			'data-testid': 'notes'
		});

		await expect.element(region).toHaveClass('toast-region', 'top');
		await expect.element(region).not.toHaveClass('hidden');
		expect(rect(region.element()).width).toBe(320);
		await expect.element(region).toHaveAttribute('data-testid', 'notes');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.top { inset-block-end: auto; inset-block-start: 0 }</style>');
		const { region } = await setup({ class: 'top' });

		expect(rect(region.element()).top).toBe(0);
	});

	it('binds ref to the region', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Toast, {
			label: 'Notifications',
			dismissLabel: 'Dismiss',
			toasts: [saved],
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('region', { name: 'Notifications' }).element());
	});

	it('keeps the attributes it owns', async () => {
		// @ts-expect-error `role`, `popover` and `aria-label` are owned.
		const owned: Partial<ToastProps> = { role: 'status', popover: 'auto', 'aria-label': 'Other' };
		const { region } = await setup(owned);

		await expect.element(region).toHaveAttribute('role', 'region');
		await expect.element(region).toHaveAttribute('popover', 'manual');
		await expect.element(region).toHaveAttribute('aria-label', 'Notifications');
	});

	it('runs a consumer onkeydown before its own, and keeps the toast when it prevents Escape', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => event.preventDefault());
		const { items, dismissButtons, ondismiss } = await setup({ toasts: [saved], onkeydown });
		await focusByTab(dismissButtons()[0]);

		await userEvent.keyboard('{Escape}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'Escape' }));
		expect(items()).toHaveLength(1);
		expect(ondismiss).not.toHaveBeenCalled();
	});

	it('runs consumer focus and pointer handlers alongside its own', async () => {
		const handlers = {
			onfocusin: vi.fn(),
			onfocusout: vi.fn(),
			onpointerenter: vi.fn(),
			onpointerleave: vi.fn()
		};
		// A time no hover outlasts on a loaded machine, so the toast is still there to hover.
		const advance = toastTimers();
		const { items, dismissButtons, elsewhere } = await setup({
			toasts: [saved],
			duration: 10_000,
			...handlers
		});

		await userEvent.hover(dismissButtons()[0]);
		await focusByTab(dismissButtons()[0]);
		await userEvent.click(elsewhere);
		advance(10_000);

		for (const [handler, type] of [
			[handlers.onfocusin, 'focusin'],
			[handlers.onfocusout, 'focusout'],
			[handlers.onpointerenter, 'pointerenter'],
			[handlers.onpointerleave, 'pointerleave']
		] as const)
			expect(handler).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type }));
		await expect.poll(items).toHaveLength(0);
	});
});
