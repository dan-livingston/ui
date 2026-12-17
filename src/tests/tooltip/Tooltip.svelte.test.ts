import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { TooltipProps } from '#lib';
import TooltipFixture from '../fixtures/TooltipFixture.svelte';
import { addToBody } from '../fixtures/add-to-body.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { centerOf } from '../fixtures/on-top.js';
import { overrideToken } from '../fixtures/tokens.js';
import { advanceableTimers } from '../fixtures/timers.js';

type FixtureProps = Partial<ComponentProps<typeof TooltipFixture>>;

/**
 * Renders a tooltip between a paragraph and a button, centered so it has room on every side. It
 * clicks the paragraph first: that focuses the page, so the next Tab reaches the trigger, and moves
 * the pointer off wherever the last test left it, which may be where the trigger renders.
 */
async function setup(props: FixtureProps = {}) {
	addToBody('<p>Before</p>');
	await userEvent.click(page.getByText('Before'));
	const target = addToBody('<div style="padding: 30vh 30vw"></div>') as HTMLElement;
	const result = await render(TooltipFixture, {
		target,
		props: { text: 'Copy to clipboard', delay: 0, ...props }
	});
	addToBody('<button type="button">After</button>');
	const trigger = page.getByRole('button', { name: (props.label as string | undefined) ?? 'Copy' });
	const tooltip = page.getByRole('tooltip', { includeHidden: true });
	const rects = () => ({
		trigger: trigger.element().getBoundingClientRect(),
		tooltip: tooltip.element().getBoundingClientRect()
	});
	return { ...result, trigger, tooltip, rects };
}

/**
 * Milliseconds from the pointer entering `trigger` to `tooltip` opening, measured in the page, so
 * the time a command takes to reach it doesn't count.
 */
function showDelay(trigger: Element, tooltip: Element) {
	let entered = 0;
	let opened = 0;
	trigger.addEventListener('pointerenter', () => (entered = performance.now()));
	tooltip.addEventListener('beforetoggle', (event) => {
		if ((event as ToggleEvent).newState === 'open') opened = performance.now();
	});
	return () => opened - entered;
}

/** Whether `tooltip` opens at any point from now on, however briefly. */
function everOpened(tooltip: Element) {
	let opened = false;
	tooltip.addEventListener('beforetoggle', (event) => {
		if ((event as ToggleEvent).newState === 'open') opened = true;
	});
	return () => opened;
}

/** Longer than the delay before the tooltip hides once the pointer leaves. */
const pastHideDelay = 400;

describe('Tooltip', () => {
	it('describes its trigger with its text while hidden', async () => {
		const { trigger, tooltip } = await setup();

		await expect.element(tooltip).not.toBeVisible();
		await expect.element(tooltip).toHaveTextContent('Copy to clipboard');
		await expect.element(trigger).toHaveAccessibleDescription('Copy to clipboard');
	});

	it('renders no tooltip, and describes nothing, without text', async () => {
		const { trigger, tooltip } = await setup({ text: '' });

		await userEvent.hover(trigger);
		await userEvent.tab();

		await expect.element(trigger).toHaveFocus();
		await expect.element(tooltip).not.toBeInTheDocument();
		await expect.element(trigger).not.toHaveAttribute('aria-describedby');
	});

	it('shows on keyboard focus, keeping focus on the trigger, and hides on blur', async () => {
		const { trigger, tooltip } = await setup();

		await userEvent.tab();
		await expect.element(trigger).toHaveFocus();
		await expect.element(tooltip).toBeVisible();

		await userEvent.tab();
		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		await expect.element(tooltip).not.toBeVisible();
	});

	it('shows on hover and hides when the pointer leaves', async () => {
		const { trigger, tooltip } = await setup();

		await userEvent.hover(trigger);
		await expect.element(tooltip).toBeVisible();

		await userEvent.hover(page.getByRole('button', { name: 'After' }));
		await expect.element(tooltip).not.toBeVisible();
	});

	it('waits for the delay before showing on hover', async () => {
		const { trigger, tooltip } = await setup({ delay: 500 });
		const delay = showDelay(trigger.element(), tooltip.element());

		await userEvent.hover(trigger);

		await expect.element(tooltip, { timeout: 3000 }).toBeVisible();
		expect(delay()).toBeGreaterThanOrEqual(450);
	});

	it('waits a moment before showing on hover by default', async () => {
		const { trigger, tooltip } = await setup({ delay: undefined });
		const delay = showDelay(trigger.element(), tooltip.element());

		await userEvent.hover(trigger);

		await expect.element(tooltip, { timeout: 3000 }).toBeVisible();
		expect(delay()).toBeGreaterThanOrEqual(250);
		expect(delay()).toBeLessThan(1000);
	});

	it('does not show when the pointer leaves before the delay', async () => {
		const advance = advanceableTimers();
		const { trigger, tooltip } = await setup({ delay: 1000 });
		const opened = everOpened(tooltip.element());
		const after = page.getByRole('button', { name: 'After' });

		await commands.movePointer([centerOf(trigger.element()), centerOf(after.element())], 1);
		// A show the leave failed to cancel would fire after the hide delay, and stay.
		advance(1300);

		expect(opened()).toBe(false);
	});

	it('shows on focus without waiting for the delay', async () => {
		const { tooltip } = await setup({ delay: 5000 });

		await userEvent.tab();

		await expect.element(tooltip, { timeout: 1000 }).toBeVisible();
	});

	// Under a full run's load, the steps across the gap can land further apart than the hide delay.
	// A hide delay that's missing or too short fails every try.
	it('stays open while the pointer crosses the gap onto it', { retry: 2 }, async () => {
		const advance = advanceableTimers();
		const { trigger, tooltip, rects } = await setup();
		await userEvent.hover(trigger);
		await expect.element(tooltip).toBeVisible();
		const from = centerOf(trigger.element());
		const { trigger: below, tooltip: above } = rects();
		const inGap = { x: from.x, y: (above.bottom + below.top) / 2 };

		// One move each into the gap and onto the tooltip: a move per pixel is a round trip per
		// pixel, which under load outlasts the hide delay.
		await commands.movePointer([from, inGap, centerOf(tooltip.element())], 1);
		advance(pastHideDelay);

		await expect.element(tooltip).toBeVisible();
	});

	it('stays open while focused, after the pointer leaves', async () => {
		const advance = advanceableTimers();
		const { trigger, tooltip } = await setup();
		await userEvent.tab();
		await userEvent.hover(trigger);

		await userEvent.unhover(trigger);
		advance(pastHideDelay);

		await expect.element(tooltip).toBeVisible();
	});

	it('stays open while hovered, after focus leaves', async () => {
		const advance = advanceableTimers();
		const { trigger, tooltip } = await setup();
		await userEvent.hover(trigger);
		await userEvent.tab();
		await expect.element(tooltip).toBeVisible();

		await userEvent.tab();
		advance(pastHideDelay);

		await expect.element(tooltip).toBeVisible();
	});

	it('dismisses on Escape, keeping focus on the trigger, and shows again on the next focus', async () => {
		const { trigger, tooltip } = await setup();
		await userEvent.tab();
		await expect.element(tooltip).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await expect.element(tooltip).not.toBeVisible();
		await expect.element(trigger).toHaveFocus();

		await userEvent.tab();
		await userEvent.tab({ shift: true });
		await expect.element(tooltip).toBeVisible();
	});

	it('dismisses on Escape while only hovered, and shows again on the next hover', async () => {
		const advance = advanceableTimers();
		const { trigger, tooltip } = await setup();
		await userEvent.hover(trigger);
		await expect.element(tooltip).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await expect.element(tooltip).not.toBeVisible();

		await userEvent.hover(page.getByRole('button', { name: 'After' }));
		advance(pastHideDelay);
		await userEvent.hover(trigger);
		await expect.element(tooltip).toBeVisible();
	});

	it('stays dismissed by Escape when a hover was about to show it', async () => {
		const advance = advanceableTimers();
		const { trigger, tooltip } = await setup({ delay: 1000 });
		await userEvent.tab();
		await expect.element(tooltip).toBeVisible();
		await userEvent.hover(trigger);

		await userEvent.keyboard('{Escape}');
		advance(1300);

		await expect.element(tooltip).not.toBeVisible();
	});

	it('shows again when the pointer returns right after Escape', async () => {
		const { trigger, tooltip } = await setup();
		await userEvent.hover(trigger);
		await expect.element(tooltip).toBeVisible();
		await userEvent.keyboard('{Escape}');
		const after = page.getByRole('button', { name: 'After' }).element();

		await commands.movePointer([centerOf(after), centerOf(trigger.element())], 1);

		await expect.element(tooltip).toBeVisible();
	});

	it('never takes focus itself', async () => {
		const { trigger, tooltip } = await setup();
		await userEvent.tab();
		await expect.element(tooltip).toBeVisible();

		await userEvent.tab();

		await expect.element(trigger).not.toHaveFocus();
		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('shows above the trigger, centered on it, by default', async () => {
		const { rects } = await setup();
		await userEvent.tab();

		const { trigger, tooltip } = rects();
		expect(trigger.top - tooltip.bottom).toBeCloseTo(4);
		expect(tooltip.x + tooltip.width / 2).toBeCloseTo(trigger.x + trigger.width / 2, 1);
	});

	it.each([
		[
			'shows a tooltip on the end side to the left',
			{ side: 'end' },
			({ trigger, tooltip }: Rects) => expect(trigger.left - tooltip.right).toBeCloseTo(4)
		],
		[
			'aligns a tooltip to the start with the right edge',
			{ side: 'bottom', align: 'start' },
			({ trigger, tooltip }: Rects) => expect(tooltip.right).toBeCloseTo(trigger.right)
		]
	] as const)('%s in right-to-left text', async (_, props, check) => {
		rightToLeftPage();
		const { rects } = await setup(props);
		await userEvent.tab();

		check(rects());
	});

	it('shows on the given side, aligned as given', async () => {
		const { rects } = await setup({ side: 'bottom', align: 'start' });
		await userEvent.tab();

		const { trigger, tooltip } = rects();
		expect(tooltip.top - trigger.bottom).toBeCloseTo(4);
		expect(tooltip.left).toBeCloseTo(trigger.left);
	});

	it('describes a library Button and shows and dismisses on it', async () => {
		const { trigger, tooltip, rects } = await setup({ withButton: true });

		await expect.element(trigger).toHaveAccessibleDescription('Copy to clipboard');
		await userEvent.hover(trigger);
		await expect.element(tooltip).toBeVisible();
		expect(rects().trigger.top - rects().tooltip.bottom).toBeCloseTo(4);
		await userEvent.keyboard('{Escape}');
		await expect.element(tooltip).not.toBeVisible();
	});
});

describe('Tooltip styles', () => {
	it('inverts the page colors, from the design tokens', async () => {
		const { tooltip } = await setup();
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 140)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.02 90)');
		await userEvent.tab();

		const style = getComputedStyle(tooltip.element());
		expect(style.backgroundColor).toBe('oklch(0.3 0.1 140)');
		expect(style.color).toBe('oklch(0.98 0.02 90)');
	});

	it('draws its edge in forced colors mode', async () => {
		await forceColors();
		const { tooltip } = await setup();
		await userEvent.tab();

		const style = getComputedStyle(tooltip.element());
		const [canvas, canvasText] = systemColors('Canvas', 'CanvasText');
		expect(style.borderTopStyle).toBe('solid');
		expect([style.borderTopColor, style.backgroundColor, style.color]).toEqual([
			canvasText,
			canvas,
			canvasText
		]);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(TooltipFixture, { target: wrapper, props: { text: 'Copy to clipboard' } });

		expect(fontOf(page.getByRole('tooltip', { includeHidden: true }).element())).toEqual(
			fontOf(wrapper)
		);
	});

	it('keeps short text on one line, wider than a narrow trigger', async () => {
		const { tooltip, rects } = await setup({ label: 'C', text: 'Copy to clipboard' });
		await userEvent.tab();

		const lines = document.createRange();
		lines.selectNodeContents(tooltip.element());
		expect(lines.getClientRects()).toHaveLength(1);
		expect(rects().tooltip.width).toBeGreaterThan(rects().trigger.width);
	});

	it('wraps long text within a maximum width', async () => {
		const { tooltip } = await setup({ text: 'A long description '.repeat(20) });
		await userEvent.tab();

		const { width } = tooltip.element().getBoundingClientRect();
		expect(width).toBeCloseTo(20 * 16);
	});
});

describe('Tooltip attributes', () => {
	it('merges the trigger’s own description and style with its own', async () => {
		addToBody('<p id="copy-hint">Copies the link only</p>');
		const { trigger, rects } = await setup({
			triggerDescribedBy: 'copy-hint',
			triggerStyle: 'margin-inline-start: 3rem'
		});
		await userEvent.tab();

		await expect
			.element(trigger)
			.toHaveAccessibleDescription('Copy to clipboard Copies the link only');
		expect(getComputedStyle(trigger.element()).marginInlineStart).toBe('48px');
		const { trigger: box, tooltip } = rects();
		expect(box.top - tooltip.bottom).toBeCloseTo(4);
		expect(tooltip.x + tooltip.width / 2).toBeCloseTo(box.x + box.width / 2, 1);
	});

	it('describes the trigger by a consumer id', async () => {
		const { trigger, tooltip } = await setup({ id: 'copy-tip' });

		await expect.element(tooltip).toHaveAttribute('id', 'copy-tip');
		await expect.element(trigger).toHaveAttribute('aria-describedby', 'copy-tip');
	});

	it('merges a consumer class and style, keeping its position', async () => {
		const { tooltip, rects } = await setup({ class: 'wide', style: 'inline-size: 15rem' });
		await userEvent.tab();

		await expect.element(tooltip).toHaveClass('tooltip', 'wide');
		const { trigger, tooltip: box } = rects();
		expect(box.width).toBeCloseTo(15 * 16);
		expect(trigger.top - box.bottom).toBeCloseTo(4);
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.square { border-radius: 0 }</style>');
		const { tooltip } = await setup({ class: 'square' });

		expect(getComputedStyle(tooltip.element()).borderTopLeftRadius).toBe('0px');
	});

	it('passes other attributes to the tooltip', async () => {
		const { tooltip } = await setup({ 'data-testid': 'tip', lang: 'en' });

		await expect.element(tooltip).toHaveAttribute('data-testid', 'tip');
		await expect.element(tooltip).toHaveAttribute('lang', 'en');
	});

	it('binds ref to the tooltip', async () => {
		let ref: HTMLSpanElement | null | undefined;
		await render(TooltipFixture, {
			text: 'Copy to clipboard',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('tooltip', { includeHidden: true }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<TooltipProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'status' },
			// @ts-expect-error `popover` is owned.
			{ popover: 'auto' },
			// @ts-expect-error `tabindex` is owned.
			{ tabindex: 0 },
			// @ts-expect-error `contenteditable` is owned.
			{ contenteditable: 'true' }
		];
		const { tooltip } = await setup(Object.assign({}, ...owned) as Partial<TooltipProps>);

		await expect.element(tooltip).toHaveAttribute('role', 'tooltip');
		await expect.element(tooltip).toHaveAttribute('popover', 'manual');
		await expect.element(tooltip).not.toHaveAttribute('tabindex');
		await expect.element(tooltip).not.toHaveAttribute('contenteditable');
	});

	it('runs consumer pointer handlers alongside its own', async () => {
		const advance = advanceableTimers();
		const onpointerenter = vi.fn();
		const onpointerleave = vi.fn();
		const { trigger, tooltip } = await setup({ onpointerenter, onpointerleave });
		await userEvent.hover(trigger);

		await userEvent.hover(tooltip);
		advance(pastHideDelay);
		await expect.element(tooltip).toBeVisible();
		expect(onpointerenter).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));

		await userEvent.hover(page.getByRole('button', { name: 'After' }));
		expect(onpointerleave).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		await expect.element(tooltip).not.toBeVisible();
	});
});

type Rects = { trigger: DOMRect; tooltip: DOMRect };
