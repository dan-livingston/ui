import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { WindowSplitter, type WindowSplitterProps } from '#lib';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab, tabTo } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { centerOf } from '../fixtures/on-top.js';
import { rect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';
import { resizeViewport } from '../fixtures/viewport.js';
import { frames } from '../fixtures/wait.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';

type Props = ComponentProps<typeof WindowSplitter>;

// 408px leaves the panes 400px beside the 8px splitter, so each percent is 4px.
async function setup(props: Partial<Props> = {}, target?: HTMLElement) {
	const onchange = vi.fn();
	const result = await render(WindowSplitter, {
		target,
		props: {
			label: 'Folders',
			primary: textSnippet('Inbox'),
			secondary: textSnippet('Lunch on Friday?'),
			value: 40,
			onchange,
			style: 'width: 408px; height: 208px',
			...props
		}
	});
	const splitter = page.getByRole('separator', { name: 'Folders' });
	return { ...result, splitter, onchange, ...parts(splitter) };
}

/** Panes holding a button each, for tests that Tab through their content. */
const withButtons = {
	primary: textSnippet('<button type="button">Inbox</button>'),
	secondary: textSnippet('<button type="button">Lunch on Friday?</button>')
};

/** Tabs from the Before button that `betweenButtons` adds until `target` has focus. */
async function tabFromBefore(target: Locator) {
	await focusByTab(page.getByRole('button', { name: 'Before' }));
	await tabTo(target);
}

/** The splitter's unlabelled parts, reached from the splitter. */
function parts(splitter: Locator) {
	const root = () => splitter.element().parentElement!;
	const primaryPane = () => splitter.element().previousElementSibling!;
	const secondaryPane = () => splitter.element().nextElementSibling!;
	const line = () => splitter.element().firstElementChild!;
	return { root, primaryPane, secondaryPane, line };
}

/**
 * The point `by` pixels across (or down, for a horizontal splitter) from the splitter's centre.
 * Keep it inside the viewport: on CI the test frame fills the browser window, and Playwright's
 * Firefox reports a move outside the window at 0, 0 with no button held, and drops the release.
 */
function beside(splitter: Locator, by: number, orientation = 'vertical') {
	const { x, y } = centerOf(splitter.element());
	return orientation === 'vertical' ? { x: x + by, y } : { x, y: y + by };
}

/**
 * Expects the splitter's value to settle within half a percent of `value`. Firefox rounds the
 * pointer to whole pixels, a quarter percent each at the panes' 400px, so a drag can land beside it.
 */
async function expectNear(splitter: Locator, value: number) {
	await expect
		.poll(() => Number(splitter.element().getAttribute('aria-valuenow')))
		.toBeCloseTo(value, 0);
}

describe('WindowSplitter', () => {
	it('is a focusable separator named by its label, with the primary pane’s share as its value', async () => {
		const { splitter, primaryPane } = await setup();

		await expect.element(splitter).toHaveAccessibleName('Folders');
		await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		await expect.element(splitter).toHaveAttribute('aria-valuemin', '0');
		await expect.element(splitter).toHaveAttribute('aria-valuemax', '100');
		await expect.element(splitter).toHaveAttribute('aria-orientation', 'vertical');
		await expect
			.element(splitter)
			.toHaveAttribute('aria-controls', primaryPane().getAttribute('id'));
		await expect.element(page.getByText('Inbox')).toBeVisible();
		await expect.element(page.getByText('Lunch on Friday?')).toBeVisible();
	});

	it('controls the pane before it, which holds the primary content', async () => {
		const { primaryPane } = await setup();

		expect(primaryPane()).toContainElement(page.getByText('Inbox').element());
	});

	it('splits the space equally without a value', async () => {
		const { splitter, primaryPane, secondaryPane } = await setup({ value: undefined });

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '50');
		expect(rect(primaryPane()).width).toBeCloseTo(200, 0);
		expect(rect(secondaryPane()).width).toBeCloseTo(200, 0);
	});

	it('keeps its value within a custom range', async () => {
		const { splitter } = await setup({ value: 5, min: 20, max: 70 });

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '20');
		await expect.element(splitter).toHaveAttribute('aria-valuemin', '20');
		await expect.element(splitter).toHaveAttribute('aria-valuemax', '70');
	});

	it('takes its name from a consumer aria-labelledby, such as the primary pane’s heading', async () => {
		addToBody('<h2 id="folders-heading">Mail folders</h2>');
		await setup({ 'aria-labelledby': 'folders-heading' });

		await expect.element(page.getByRole('separator')).toHaveAccessibleName('Mail folders');
	});

	it('sits in the tab order between the panes’ content', async () => {
		const { splitter } = await setup(withButtons);

		await focusByTab(page.getByRole('button', { name: 'Inbox' }));
		await userEvent.tab();
		await expect.element(splitter).toHaveFocus();
		await userEvent.tab();
		await expect.element(page.getByRole('button', { name: 'Lunch on Friday?' })).toHaveFocus();
	});

	it.each([
		['ArrowRight', 45],
		['ArrowLeft', 35],
		['Home', 0],
		['End', 100]
	])('moves with %s', async (key, next) => {
		const { splitter, onchange } = await setup();
		await focusByTab(splitter);

		await userEvent.keyboard(`{${key}}`);

		await expect.element(splitter).toHaveAttribute('aria-valuenow', String(next));
		expect(onchange).toHaveBeenCalledExactlyOnceWith(next);
	});

	it('moves by 5 given a step that is not a positive number', async () => {
		const { splitter } = await setup({ step: 0 });
		await focusByTab(splitter);

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '45');
	});

	// Going back, Meta+Right and Ctrl+Enter have no default action a test can see in every engine,
	// nor has Ctrl+Home in WebKit, which scrolls to the top with Cmd+Up instead.
	it.each([
		'{Alt>}{ArrowLeft}{/Alt}',
		'{Control>}{Home}{/Control}',
		'{Meta>}{ArrowRight}{/Meta}',
		'{Control>}{Enter}{/Control}'
	])('leaves %s to the browser', async (keys) => {
		const { splitter, onchange } = await setup();
		await focusByTab(splitter);
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard(keys);

		expect(allowed()).toBe(true);
		await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		expect(onchange).not.toHaveBeenCalled();
	});

	// WebKit doesn't scroll on Ctrl+Home, as Safari scrolls to the top with Cmd+Up instead.
	it.skipIf(server.browser === 'webkit')(
		'leaves Control+Home to the browser, which scrolls to the top',
		async () => {
			scrolledPage();
			const { splitter, onchange } = await setup();
			await focusByTab(splitter);
			expect(document.scrollingElement!.scrollTop).toBeGreaterThan(0);

			await userEvent.keyboard('{Control>}{Home}{/Control}');

			await expect.poll(() => document.scrollingElement!.scrollTop).toBe(0);
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
			expect(onchange).not.toHaveBeenCalled();
		}
	);

	it('ignores Up and Down, which move only a horizontal splitter', async () => {
		const { splitter, onchange } = await setup();
		await focusByTab(splitter);

		await userEvent.keyboard('{ArrowUp}{ArrowDown}');

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('moves by its step', async () => {
		const { splitter } = await setup({ step: 2.5 });
		await focusByTab(splitter);

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '42.5');
	});

	it('stops at the ends of its range, without reporting a key that cannot move it', async () => {
		const { splitter, onchange } = await setup({ value: 30, min: 30, max: 60 });
		await focusByTab(splitter);

		await userEvent.keyboard('{ArrowLeft}{Home}');
		expect(onchange).not.toHaveBeenCalled();

		await userEvent.keyboard('{End}{ArrowRight}');
		await expect.element(splitter).toHaveAttribute('aria-valuenow', '60');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(60);
	});

	it('resizes the panes to follow its value', async () => {
		const { splitter, primaryPane, secondaryPane } = await setup();
		await focusByTab(splitter);

		expect(rect(primaryPane()).width).toBeCloseTo(160, 0);
		expect(rect(secondaryPane()).width).toBeCloseTo(240, 0);

		await userEvent.keyboard('{ArrowRight}');

		expect(rect(primaryPane()).width).toBeCloseTo(180, 0);
		expect(rect(secondaryPane()).width).toBeCloseTo(220, 0);
		expect(rect(splitter.element()).left).toBeCloseTo(rect(primaryPane()).right, 0);
	});

	it('keeps the panes’ sizes whatever their content', async () => {
		const wide = textSnippet(`<div style="width: 1000px">${'Wide '.repeat(50)}</div>`);
		const { primaryPane, secondaryPane } = await setup({ primary: wide, secondary: wide });

		expect(rect(primaryPane()).width).toBeCloseTo(160, 0);
		expect(rect(secondaryPane()).width).toBeCloseTo(240, 0);
	});

	it('keeps the page from scrolling on the keys it handles', async () => {
		const scrolled = scrolledPage();
		const { splitter } = await setup();
		await focusByTab(splitter);
		const before = scrolled();

		await userEvent.keyboard('{ArrowRight}{ArrowLeft}{End}{Home}');

		expect(scrolled()).toEqual(before);
		await expect.element(splitter).toHaveAttribute('aria-valuenow', '0');
	});

	it('leaves Tab to the browser', async () => {
		const { splitter } = await setup({}, betweenButtons());
		await tabFromBefore(splitter);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	describe('collapsing', () => {
		it('collapses the primary pane with Enter, and restores its size with Enter again', async () => {
			const { splitter, primaryPane, onchange } = await setup();
			await focusByTab(splitter);

			await userEvent.keyboard('{Enter}');
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '0');
			expect(rect(primaryPane()).width).toBe(0);

			await userEvent.keyboard('{Enter}');
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
			expect(rect(primaryPane()).width).toBeCloseTo(160, 0);
			expect(onchange.mock.calls).toEqual([[0], [40]]);
		});

		it('collapses to its min', async () => {
			const { splitter } = await setup({ min: 15 });
			await focusByTab(splitter);

			await userEvent.keyboard('{Enter}');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '15');
		});

		it('restores the size it had before reaching its min by any key', async () => {
			const { splitter } = await setup();
			await focusByTab(splitter);

			await userEvent.keyboard('{ArrowRight}{Home}{Enter}');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '45');
		});

		it('opens a pane that started collapsed to an equal split', async () => {
			const { splitter, onchange } = await setup({ value: 0 });
			await focusByTab(splitter);

			await userEvent.keyboard('{Enter}');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '50');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(50);
		});

		it('makes a collapsed pane’s content inert, out of the tab order', async () => {
			const { splitter } = await setup(withButtons, betweenButtons());
			await tabFromBefore(splitter);

			await userEvent.keyboard('{Enter}');

			expect(
				page.getByRole('button', { name: 'Inbox' }).element().closest('[inert]')
			).not.toBeNull();
			await userEvent.tab({ shift: true });
			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
		});

		it('keeps panes usable at a min and max that leave them room', async () => {
			const { splitter } = await setup({ ...withButtons, min: 15, max: 80 }, betweenButtons());
			const inbox = page.getByRole('button', { name: 'Inbox' });
			const lunch = page.getByRole('button', { name: 'Lunch on Friday?' });

			await tabFromBefore(splitter);
			await userEvent.keyboard('{Enter}');
			await userEvent.tab({ shift: true });
			await expect.element(inbox).toHaveFocus();

			await userEvent.tab();
			await userEvent.keyboard('{End}');
			await userEvent.tab();
			await expect.element(lunch).toHaveFocus();
		});

		it('makes the secondary pane inert when the primary pane fills the space', async () => {
			const { splitter } = await setup(withButtons, betweenButtons());
			await tabFromBefore(splitter);

			await userEvent.keyboard('{End}');

			expect(
				page.getByRole('button', { name: 'Lunch on Friday?' }).element().closest('[inert]')
			).not.toBeNull();
			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});
	});

	describe('scrolling', () => {
		const long = textSnippet(`<p>${'Lunch on Friday? '.repeat(200)}</p>`);
		const short = textSnippet('<p>Lunch on Friday?</p>');

		it('puts a pane whose content overflows it in the tab order, so the keyboard can scroll it', async () => {
			const { splitter, secondaryPane } = await setup({ secondary: long }, betweenButtons());
			// Chrome and Firefox make such a scroller focusable themselves, so only Safari shows the
			// component's own tabindex at work; it's checked directly in every engine.
			expect(secondaryPane()).toHaveAttribute('tabindex', '0');
			await tabFromBefore(splitter);

			await userEvent.tab();
			expect(document.activeElement).toBe(secondaryPane());
			await userEvent.keyboard('{ArrowDown}');

			await expect.poll(() => secondaryPane().scrollTop).toBeGreaterThan(0);
		});

		it('follows content that starts or stops overflowing after mount', async () => {
			const { splitter, secondaryPane, rerender } = await setup(
				{ secondary: short },
				betweenButtons()
			);

			await rerender({ secondary: long });
			await expect.poll(() => secondaryPane().getAttribute('tabindex')).toBe('0');
			await tabFromBefore(splitter);
			await userEvent.tab();
			expect(document.activeElement).toBe(secondaryPane());

			await userEvent.tab({ shift: true });
			await rerender({ secondary: short });
			await expect.poll(() => secondaryPane().hasAttribute('tabindex')).toBe(false);
			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('follows content that grows in place', async () => {
			const paragraph = createRawSnippet(() => ({ render: () => '<p>Lunch on Friday?</p>' }));
			const { splitter, secondaryPane } = await setup({ secondary: paragraph }, betweenButtons());
			// Overlay scrollbars, as on macOS, take no room, so the pane's own box doesn't change as
			// its content starts to overflow; classic ones would shrink it and hide the difference.
			(secondaryPane() as HTMLElement).style.scrollbarWidth = 'none';
			// Past the observers' first report, which would see the change whatever they watch.
			await frames();

			secondaryPane().querySelector('p')!.style.height = '500px';

			await expect.poll(() => secondaryPane().getAttribute('tabindex')).toBe('0');
			await tabFromBefore(splitter);
			await userEvent.tab();
			expect(document.activeElement).toBe(secondaryPane());
		});

		it('follows a pane that grows to fit its content', async () => {
			const tall = textSnippet('<p style="margin: 0; height: 150px">Lunch on Friday?</p>');
			const { splitter, secondaryPane } = await setup(
				{ secondary: tall, orientation: 'horizontal' },
				betweenButtons()
			);
			expect(secondaryPane()).toHaveAttribute('tabindex', '0');
			await tabFromBefore(splitter);
			await userEvent.tab();
			expect(document.activeElement).toBe(secondaryPane());

			await userEvent.tab({ shift: true });
			await userEvent.keyboard('{Home}');
			await expect.poll(() => secondaryPane().hasAttribute('tabindex')).toBe(false);
			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('shows a focus ring in the accent color on a focused pane', async () => {
			const { splitter, secondaryPane } = await setup({ secondary: long }, betweenButtons());
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await tabFromBefore(splitter);

			await userEvent.tab();

			const style = getComputedStyle(secondaryPane());
			expect(style.outlineStyle).toBe('solid');
			expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		});
	});

	it('writes the new value back through bind:value', async () => {
		let value: number | undefined = 40;
		await render(WindowSplitter, {
			label: 'Folders',
			primary: textSnippet('Inbox'),
			secondary: textSnippet('Message'),
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});
		await focusByTab(page.getByRole('separator'));

		await userEvent.keyboard('{ArrowRight}');

		expect(value).toBe(45);
	});

	it('follows a new value from the parent', async () => {
		const { splitter, primaryPane, rerender } = await setup();

		await rerender({ value: 70 });

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '70');
		expect(rect(primaryPane()).width).toBeCloseTo(280, 0);
	});

	describe('dragging', () => {
		it('follows a drag, focusing the splitter, and stops when released', async () => {
			const { splitter, onchange } = await setup();

			await commands.dragPointer([centerOf(splitter.element()), beside(splitter, 100)]);
			await expectNear(splitter, 65);
			await expect.element(splitter).toHaveFocus();
			const released = splitter.element().getAttribute('aria-valuenow');
			expect(onchange).toHaveBeenLastCalledWith(Number(released));
			onchange.mockClear();

			await commands.movePointer([beside(splitter, -100)]);

			await expect.element(splitter).toHaveAttribute('aria-valuenow', released);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('runs a consumer onpointermove and onlostpointercapture alongside its own', async () => {
			const onpointermove = vi.fn();
			const onlostpointercapture = vi.fn();
			const { splitter } = await setup({ onpointermove, onlostpointercapture });

			await commands.dragPointer([centerOf(splitter.element()), beside(splitter, 100)]);

			await expectNear(splitter, 65);
			expect(onpointermove).toHaveBeenCalledWith(
				expect.objectContaining({ type: 'pointermove', buttons: 1 })
			);
			expect(onlostpointercapture).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		});

		it('keeps the splitter where it was grabbed, rather than jumping to centre it', async () => {
			const { splitter } = await setup();
			const { right, top, height } = rect(splitter.element());
			const edge = { x: right - 1, y: top + height / 2 };

			await commands.dragPointer([edge, { x: edge.x + 40, y: edge.y }]);

			await expectNear(splitter, 50);
		});

		it('keeps following a drag that leaves it, stopping at its range’s ends', async () => {
			await resizeViewport(1024, 768);
			const { splitter } = await setup({ max: 80 });

			await commands.dragPointer([centerOf(splitter.element()), beside(splitter, 300)]);

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '80');
		});

		it('measures a drag from the right in right-to-left text', async () => {
			rightToLeftPage();
			const { splitter } = await setup();

			await commands.dragPointer([centerOf(splitter.element()), beside(splitter, -40)]);

			await expectNear(splitter, 50);
		});

		it('restores the size the drag started from on Enter after dragging the pane closed', async () => {
			const { splitter } = await setup();

			await commands.dragPointer([
				centerOf(splitter.element()),
				beside(splitter, -100),
				beside(splitter, -160)
			]);
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '0');
			await userEvent.keyboard('{Enter}');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		});

		it('keeps the size to restore when dragged closed from collapsed', async () => {
			const { splitter, onchange } = await setup();
			await focusByTab(splitter);
			await userEvent.keyboard('{Enter}');
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '0');
			onchange.mockClear();

			await commands.dragPointer([
				centerOf(splitter.element()),
				beside(splitter, 80),
				beside(splitter, -40)
			]);
			// The splitter starts at 0, so wait for the drag to reach the page and close it again,
			// rather than for the value, which Firefox can show before the moves arrive.
			await expect.poll(() => onchange.mock.lastCall).toEqual([0]);
			expect(onchange.mock.calls.length).toBeGreaterThan(1);
			await userEvent.keyboard('{Enter}');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		});

		it('ignores a press with a button other than the primary one', async () => {
			const { splitter, onchange } = await setup();

			await commands.dragPointer([centerOf(splitter.element()), beside(splitter, 100)], 'middle');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('ignores a press that a consumer onpointerdown prevents', async () => {
			const onpointerdown = vi.fn((event: PointerEvent) => {
				event.preventDefault();
			});
			const { splitter } = await setup({ onpointerdown });

			await commands.dragPointer([centerOf(splitter.element()), beside(splitter, 100)]);

			expect(onpointerdown).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		});

		it('keeps touch drags from panning the page', async () => {
			const { splitter } = await setup();

			expect(getComputedStyle(splitter.element()).touchAction).toBe('none');
		});

		it('shows a resize cursor along its axis', async () => {
			const { splitter } = await setup();
			expect(getComputedStyle(splitter.element()).cursor).toBe('col-resize');

			await setup({ orientation: 'horizontal', label: 'Preview' });
			const horizontal = page.getByRole('separator', { name: 'Preview' });
			expect(getComputedStyle(horizontal.element()).cursor).toBe('row-resize');
		});
	});

	describe('horizontal', () => {
		it('stacks the panes, with the primary one on top', async () => {
			const { splitter, primaryPane, secondaryPane } = await setup({
				orientation: 'horizontal'
			});

			await expect.element(splitter).toHaveAttribute('aria-orientation', 'horizontal');
			expect(rect(primaryPane()).height).toBeCloseTo(80, 0);
			expect(rect(secondaryPane()).height).toBeCloseTo(120, 0);
			expect(rect(primaryPane()).bottom).toBeCloseTo(rect(splitter.element()).top, 0);
			expect(rect(secondaryPane()).top).toBeCloseTo(rect(splitter.element()).bottom, 0);
			expect(rect(primaryPane()).width).toBeCloseTo(408, 0);
		});

		it.each([
			['ArrowDown', '45'],
			['ArrowUp', '35']
		])('moves with %s', async (key, next) => {
			const { splitter } = await setup({ orientation: 'horizontal' });
			await focusByTab(splitter);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(splitter).toHaveAttribute('aria-valuenow', next);
		});

		it('ignores Left and Right', async () => {
			const { splitter } = await setup({ orientation: 'horizontal' });
			await focusByTab(splitter);

			await userEvent.keyboard('{ArrowLeft}{ArrowRight}');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		});

		it('follows a drag down', async () => {
			const { splitter } = await setup({ orientation: 'horizontal' });

			await commands.dragPointer([
				centerOf(splitter.element()),
				beside(splitter, 40, 'horizontal')
			]);

			await expectNear(splitter, 60);
		});
	});

	describe('right to left', () => {
		it('puts the primary pane on the right', async () => {
			rightToLeftPage();
			const { splitter, primaryPane, secondaryPane, root } = await setup();

			expect(rect(primaryPane()).right).toBeCloseTo(rect(root()).right, 0);
			expect(rect(primaryPane()).width).toBeCloseTo(160, 0);
			expect(rect(splitter.element()).right).toBeCloseTo(rect(primaryPane()).left, 0);
			expect(rect(secondaryPane()).left).toBeCloseTo(rect(root()).left, 0);
		});

		it('grows the primary pane with Left Arrow, which moves the splitter left', async () => {
			rightToLeftPage();
			const { splitter } = await setup();
			await focusByTab(splitter);

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '45');

			await userEvent.keyboard('{ArrowRight}{ArrowRight}');
			await expect.element(splitter).toHaveAttribute('aria-valuenow', '35');
		});

		it('keeps Down growing the top pane of a horizontal splitter', async () => {
			rightToLeftPage();
			const { splitter } = await setup({ orientation: 'horizontal' });
			await focusByTab(splitter);

			await userEvent.keyboard('{ArrowDown}');

			await expect.element(splitter).toHaveAttribute('aria-valuenow', '45');
		});
	});

	describe('styles', () => {
		it('draws a line in the border color, centred in the splitter', async () => {
			const { splitter, line } = await setup();
			overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');

			expect(getComputedStyle(line()).backgroundColor).toBe('oklch(0.6 0.1 30)');
			expect(rect(line()).width).toBe(1);
			expect(rect(line()).height).toBe(rect(splitter.element()).height);
			expect(centerOf(line()).x).toBeCloseTo(centerOf(splitter.element()).x, 0);
		});

		it('draws a horizontal splitter’s line across it', async () => {
			const { splitter, line } = await setup({ orientation: 'horizontal' });

			expect(rect(line()).height).toBe(1);
			expect(rect(line()).width).toBe(rect(splitter.element()).width);
			expect(centerOf(line()).y).toBeCloseTo(centerOf(splitter.element()).y, 0);
		});

		it('turns the line the accent color under the pointer', async () => {
			const { splitter, line } = await setup();
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			await userEvent.hover(splitter);

			expect(getComputedStyle(line()).backgroundColor).toBe('oklch(0.5 0.2 140)');
		});

		it('shows a focus ring in the accent color when focused from the keyboard', async () => {
			const { splitter } = await setup({}, betweenButtons());
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			await tabFromBefore(splitter);

			const style = getComputedStyle(splitter.element());
			expect(style.outlineStyle).toBe('solid');
			expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		});

		it('draws the line in the text color, and under the pointer in the highlight color, in forced colors mode', async () => {
			await forceColors();
			const { splitter, line } = await setup();

			expect(getComputedStyle(line()).backgroundColor).toBe(systemColors('CanvasText')[0]);

			await userEvent.hover(splitter);

			expect(getComputedStyle(line()).backgroundColor).toBe(systemColors('Highlight')[0]);
		});

		it('takes the surrounding font', async () => {
			const wrapper = fontWrapper();
			await setup({ primary: textSnippet('Inbox') }, wrapper);

			expect(fontOf(page.getByText('Inbox').element())).toEqual(fontOf(wrapper));
		});

		it('styles itself with the design tokens, which consumers can override', async () => {
			const { splitter, line } = await setup();
			expect(rect(splitter.element()).width).toBe(8);

			overrideToken('--ui-space-2', '12px');
			overrideToken('--ui-border-width', '3px');

			expect(rect(splitter.element()).width).toBe(12);
			expect(rect(line()).width).toBe(3);
		});
	});
});

describe('WindowSplitter attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { splitter, root } = await setup({
			class: ['mail', { hidden: false }],
			style: 'width: 30rem; height: 10rem'
		});

		expect(root()).toHaveClass('window-splitter', 'mail');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(splitter).not.toHaveClass('mail');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.wide-splitter .splitter { inline-size: 20px }</style>');
		const { splitter } = await setup({ class: 'wide-splitter' });

		expect(rect(splitter.element()).width).toBe(20);
	});

	it('passes other attributes to the splitter only', async () => {
		const { splitter, root } = await setup({ 'data-testid': 'folders', title: 'Resize' });

		await expect.element(splitter).toHaveAttribute('data-testid', 'folders');
		await expect.element(splitter).toHaveAttribute('title', 'Resize');
		expect(root()).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the splitter', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(WindowSplitter, {
			label: 'Folders',
			primary: textSnippet('Inbox'),
			secondary: textSnippet('Message'),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('separator').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<WindowSplitterProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'slider' },
			// @ts-expect-error `tabindex` is owned.
			{ tabindex: -1 },
			// @ts-expect-error `aria-valuenow` is owned.
			{ 'aria-valuenow': 90 },
			// @ts-expect-error `aria-valuemin` is owned.
			{ 'aria-valuemin': 50 },
			// @ts-expect-error `aria-valuemax` is owned.
			{ 'aria-valuemax': 95 },
			// @ts-expect-error `aria-orientation` is owned.
			{ 'aria-orientation': 'horizontal' },
			// @ts-expect-error `aria-controls` is owned.
			{ 'aria-controls': 'elsewhere' },
			// @ts-expect-error `aria-label` is owned.
			{ 'aria-label': 'Other' }
		];
		const { splitter, primaryPane } = await setup(
			Object.assign({}, ...owned) as Partial<WindowSplitterProps>
		);

		await expect.element(splitter).toHaveAttribute('tabindex', '0');
		await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
		await expect.element(splitter).toHaveAttribute('aria-valuemin', '0');
		await expect.element(splitter).toHaveAttribute('aria-valuemax', '100');
		await expect.element(splitter).toHaveAttribute('aria-orientation', 'vertical');
		await expect
			.element(splitter)
			.toHaveAttribute('aria-controls', primaryPane().getAttribute('id'));
		await expect.element(splitter).toHaveAccessibleName('Folders');
	});

	it('uses a consumer id for the splitter, still controlling the primary pane', async () => {
		const { splitter, primaryPane } = await setup({ id: 'folders-splitter' });

		await expect.element(splitter).toHaveAttribute('id', 'folders-splitter');
		await expect
			.element(splitter)
			.toHaveAttribute('aria-controls', primaryPane().getAttribute('id'));
	});

	it('runs a consumer onkeydown alongside its own', async () => {
		const onkeydown = vi.fn();
		const { splitter } = await setup({ onkeydown });
		await focusByTab(splitter);

		await userEvent.keyboard('{ArrowRight}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		await expect.element(splitter).toHaveAttribute('aria-valuenow', '45');
	});

	it('skips its own handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			event.preventDefault();
		});
		const { splitter } = await setup({ onkeydown });
		await focusByTab(splitter);

		await userEvent.keyboard('{ArrowRight}{Enter}');

		await expect.element(splitter).toHaveAttribute('aria-valuenow', '40');
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { splitter } = await setup({ onfocus });

		await focusByTab(splitter);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});
