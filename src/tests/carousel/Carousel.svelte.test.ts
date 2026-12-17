import { flushSync, type ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Carousel, type CarouselProps, type CarouselSlide } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { wait } from '../fixtures/wait.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { labelPanel } from '../fixtures/labelled-snippets.js';
import { createRawSnippet } from 'svelte';
import { expectMinimumTarget, rect } from '../fixtures/rect.js';
import { unscrolledPage } from '../fixtures/scroll.js';
import { slides } from '../fixtures/slides.js';
import { advanceableTimers } from '../fixtures/timers.js';
import { hoverOutside } from '../fixtures/hover.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

const rotation = { interval: 1000, startLabel: 'Start rotation', stopLabel: 'Stop rotation' };

async function setup(props: Partial<ComponentProps<typeof Carousel>> = {}, target?: HTMLElement) {
	const onchange = vi.fn();
	const result = await render(Carousel, {
		target,
		props: {
			label: 'Landscapes',
			roleDescription: 'carousel',
			slideRoleDescription: 'slide',
			slides,
			previousLabel: 'Previous slide',
			nextLabel: 'Next slide',
			slide: labelPanel,
			onchange,
			...props
		}
	});
	const carousel = page.getByRole('region', { name: 'Landscapes' });
	const button = (name: string) => page.getByRole('button', { name, exact: true });
	const previous = button('Previous slide');
	const next = button('Next slide');
	const slideRole = props.pickerLabel ? 'tabpanel' : 'group';
	// Hidden slides are out of the accessibility tree, as a role query would otherwise skip them.
	const slide = (name: string) => page.getByRole(slideRole, { name, includeHidden: true });
	const tab = (name: string) => page.getByRole('tab', { name });
	return { ...result, carousel, button, previous, next, slide, tab, onchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

/** A slide snippet holding a button named "<label> details", so focus can land inside a slide. */
const buttonSlide = createRawSnippet((item: () => CarouselSlide) => ({
	render: () => `<p><button type="button">${item().label} details</button></p>`
}));

async function expectShown({ slide }: Setup, name: string) {
	await expect.element(slide(name)).toBeVisible();
	await expect.element(slide(name)).toHaveTextContent(`${name} panel`);
	for (const other of slides.filter(({ label }) => label !== name)) {
		await expect.element(slide(other.label)).not.toBeVisible();
	}
}

/** The slides element, which every control names in `aria-controls`. */
const slidesOf = ({ carousel }: Setup) => carousel.element().querySelector('[aria-live]')!;

// With real timers, a slide may turn before the action under test lands, so these tests
// compare the slides moved to after it with those before, not with a fixed slide.
const fast = { ...rotation, interval: 200 };
const moves = ({ onchange }: Setup) => onchange.mock.calls.length;

/** Fails if the carousel moves to another slide over a few intervals, moved on with `advance`. */
function expectStill(context: Setup, advance: (ms: number) => void) {
	const before = moves(context);
	advance(fast.interval * 3);
	expect(moves(context)).toBe(before);
}

/** Waits for the carousel to move to another slide on its own. */
async function expectMoving(context: Setup) {
	const before = moves(context);
	await expect.poll(() => moves(context)).toBeGreaterThan(before);
}

describe('Carousel', () => {
	it('renders a named carousel of named slides, showing the first', async () => {
		const context = await setup();

		await expect.element(context.carousel).toHaveAttribute('aria-roledescription', 'carousel');
		for (const { label } of slides) {
			await expect.element(context.slide(label)).toHaveAttribute('aria-roledescription', 'slide');
		}
		await expectShown(context, 'Mountains');
	});

	it('shows the slide the value names', async () => {
		const context = await setup({ value: 'lakes' });

		await expectShown(context, 'Lakes');
	});

	it('shows the first slide when the value names none', async () => {
		const context = await setup({ value: 'oceans' });

		await expectShown(context, 'Mountains');
	});

	it('names previous and next buttons that control the slides and do not submit', async () => {
		const context = await setup();

		for (const control of [context.previous, context.next]) {
			await expect.element(control).toHaveAttribute('type', 'button');
			await expect.element(control).toHaveAttribute('aria-controls', slidesOf(context).id);
		}
	});

	it.each([
		['Next slide', 'mountains', 'Lakes'],
		['Next slide', 'forests', 'Mountains'],
		['Previous slide', 'lakes', 'Mountains'],
		['Previous slide', 'mountains', 'Forests']
	])('%s moves from %s to %s, wrapping at the ends, and reports it', async (name, from, to) => {
		const context = await setup({ value: from });

		await context.button(name).click();

		await expectShown(context, to);
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith(to.toLowerCase());
	});

	it('moves with Enter and Space on the next button', async () => {
		const context = await setup();
		await focusByTab(context.previous);
		await userEvent.tab();

		await userEvent.keyboard('{Enter}');
		await expectShown(context, 'Lakes');
		await expect.element(context.next).toHaveFocus();
		await userEvent.keyboard('[Space]');

		await expectShown(context, 'Forests');
		await expect.element(context.next).toHaveFocus();
	});

	it('moves with Enter and Space on the previous button, keeping focus on it', async () => {
		const context = await setup();
		await focusByTab(context.previous);

		await userEvent.keyboard('{Enter}');
		await expectShown(context, 'Forests');
		await expect.element(context.previous).toHaveFocus();
		await userEvent.keyboard('[Space]');

		await expectShown(context, 'Lakes');
		await expect.element(context.previous).toHaveFocus();
	});

	it('writes the shown value back through bind:value', async () => {
		let bound: string | undefined = 'mountains';
		await render(Carousel, {
			slides,
			roleDescription: 'carousel',
			slideRoleDescription: 'slide',
			previousLabel: 'Previous slide',
			nextLabel: 'Next slide',
			slide: labelPanel,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});

		await page.getByRole('button', { name: 'Next slide' }).click();

		expect(bound).toBe('lakes');
	});

	it('shows a value set by the parent without reporting it', async () => {
		const context = await setup();

		await context.rerender({ value: 'forests' });

		await expectShown(context, 'Forests');
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('announces the slide the user moves to politely', async () => {
		const context = await setup();

		expect(slidesOf(context).getAttribute('aria-live')).toBe('polite');
		expect(slidesOf(context).getAttribute('aria-atomic')).toBe('false');
	});

	it('keeps the height of its tallest slide whichever is shown', async () => {
		const tall = { value: 'tall', label: 'Tall' };
		const context = await setup({ slides: [...slides, tall] });
		const tallSlide = context.slide('Tall');
		tallSlide.element().style.blockSize = '20rem';
		const height = () => rect(slidesOf(context)).height;

		expect(height()).toBe(320);
		await context.next.click();
		await expect.element(context.slide('Lakes')).toBeVisible();

		expect(height()).toBe(320);
	});

	it('shows its controls below the slides', async () => {
		const context = await setup({ rotation, pickerLabel: 'Choose a slide' });

		const slidesBottom = rect(slidesOf(context)).bottom;
		for (const control of [context.button('Stop rotation'), context.previous, context.next]) {
			expect(rect(control.element()).top).toBeGreaterThanOrEqual(slidesBottom);
		}
	});

	describe('picker', () => {
		const picker = { pickerLabel: 'Choose a slide' };
		const tablist = () => page.getByRole('tablist', { name: 'Choose a slide' });

		async function expectPicked(context: Setup, name: string) {
			await expectShown(context, name);
			for (const { label } of slides) {
				const picked = label === name;
				await expect.element(context.tab(label)).toHaveAttribute('aria-selected', String(picked));
				await expect.element(context.tab(label)).toHaveAttribute('tabindex', picked ? '0' : '-1');
			}
		}

		/** The computed style of the dot inside a tab. */
		const dot = (context: Setup, name: string) =>
			getComputedStyle(context.tab(name).element().firstElementChild!);

		/** Focuses the picked tab from the page, as a keyboard user does. */
		async function focusPicker(context: Setup, name = 'Mountains') {
			await focusByTab(context.previous);
			await userEvent.tab();
			await expect.element(context.tab(name)).toHaveFocus();
		}

		it('renders no tablist without a picker label', async () => {
			await setup();

			expect(page.getByRole('tablist').all()).toHaveLength(0);
		});

		it('renders a named tablist with a tab controlling each slide, between the buttons', async () => {
			const context = await setup(picker);

			await expect.element(tablist()).toBeVisible();
			expect(
				page
					.getByRole('tab')
					.all()
					.map((tab) => tab.element().getAttribute('aria-label'))
			).toEqual(slides.map(({ label }) => label));
			for (const { label } of slides) {
				await expect
					.element(context.tab(label))
					.toHaveAttribute('aria-controls', context.slide(label).element().id);
				expect(context.tab(label).element().localName).toBe('button');
				await expect.element(context.tab(label)).toHaveAttribute('type', 'button');
				await expect
					.element(context.slide(label))
					.toHaveAttribute('aria-labelledby', context.tab(label).element().id);
				await expect.element(context.slide(label)).not.toHaveAttribute('aria-label');
			}
			const order = [context.previous, tablist(), context.next].map((control) =>
				rect(control.element())
			);
			expect(order[0].right).toBeLessThanOrEqual(order[1].left);
			expect(order[1].right).toBeLessThanOrEqual(order[2].left);
			await expectPicked(context, 'Mountains');
		});

		it('leaves the slide role description off its tab panels', async () => {
			const context = await setup(picker);

			for (const { label } of slides) {
				await expect.element(context.slide(label)).not.toHaveAttribute('aria-roledescription');
			}
		});

		it('shows the slide whose tab is clicked, and reports it', async () => {
			const context = await setup(picker);

			await context.tab('Forests').click();

			await expectPicked(context, 'Forests');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith('forests');
		});

		it('does not report a click on the picked tab', async () => {
			const context = await setup(picker);

			await context.tab('Mountains').click();

			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('follows the previous and next buttons', async () => {
			const context = await setup(picker);

			await context.next.click();

			await expectPicked(context, 'Lakes');
		});

		it.each([
			['ArrowRight', 'Mountains', 'Lakes'],
			['ArrowRight', 'Forests', 'Mountains'],
			['ArrowLeft', 'Mountains', 'Forests'],
			['ArrowLeft', 'Lakes', 'Mountains'],
			['Home', 'Forests', 'Mountains'],
			['End', 'Mountains', 'Forests']
		])('%s moves from %s to %s, showing it', async (key, from, to) => {
			const context = await setup({ ...picker, value: from.toLowerCase() });
			await focusPicker(context, from);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.tab(to)).toHaveFocus();
			await expectPicked(context, to);
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(to.toLowerCase());
		});

		it('leaves the tablist for the next button with Tab', async () => {
			const context = await setup({ ...picker, value: 'lakes' });
			await focusPicker(context, 'Lakes');

			await userEvent.tab();

			await expect.element(context.next).toHaveFocus();
		});

		it.each([
			['ArrowLeft', 'Lakes'],
			['ArrowRight', 'Forests']
		])('%s moves toward the end of the line in right-to-left text', async (key, to) => {
			rightToLeftPage();
			const context = await setup(picker);
			await focusPicker(context);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.tab(to)).toHaveFocus();
		});

		it('follows the direction of a right-to-left subtree', async () => {
			const context = await setup(picker, addToBody('<div dir="rtl"></div>') as HTMLElement);
			await focusPicker(context);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.tab('Lakes')).toHaveFocus();
		});

		it.each(['Alt', 'Control', 'Meta'])(
			'leaves arrows held with %s to the browser',
			async (key) => {
				const context = await setup(picker);
				await focusPicker(context);
				const allowed = keyDefaultAllowed();

				await userEvent.keyboard(`{${key}>}{ArrowRight}`);
				expect(allowed()).toBe(true);
				await userEvent.keyboard(`{/${key}}`);

				await expect.element(context.tab('Mountains')).toHaveFocus();
				expect(context.onchange).not.toHaveBeenCalled();
			}
		);

		it('keeps the page from scrolling on the keys it handles', async () => {
			const context = await setup(picker);
			const expectUnscrolled = unscrolledPage();
			await focusPicker(context);

			await userEvent.keyboard('{End}');

			await expect.element(context.tab('Forests')).toHaveFocus();
			await expectUnscrolled();
		});

		it('fills the picked tab’s dot with the accent color', async () => {
			const context = await setup(picker);
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			expect(dot(context, 'Mountains').backgroundColor).toBe('oklch(0.5 0.2 140)');
			expect(dot(context, 'Lakes').backgroundColor).not.toBe('oklch(0.5 0.2 140)');
		});

		it('fills the picked tab’s dot with the system selection color in forced colors mode', async () => {
			await forceColors();
			const context = await setup(picker);

			const [selected] = systemColors('SelectedItem');
			expect(dot(context, 'Mountains').backgroundColor).toBe(selected);
			expect(dot(context, 'Lakes').backgroundColor).not.toBe(selected);
		});

		it('gives each tab a target of at least 24 pixels', async () => {
			const context = await setup(picker);

			expectMinimumTarget(context.tab('Lakes').element());
		});
	});

	describe('rotation', () => {
		const stop = (context: Setup) => context.button('Stop rotation');

		/**
		 * Clicks through the element's `click()`, which neither hovers nor focuses it, so the click
		 * lands without the hover pausing rotation or the focus stopping it first.
		 */
		function clickInPlace(control: Locator) {
			(control.element() as HTMLButtonElement).click();
			flushSync();
		}
		const start = (context: Setup) => context.button('Start rotation');

		it('renders no rotation control without rotation, and stays on its slide', async () => {
			const advance = advanceableTimers();
			const context = await setup();

			advance(10_000);

			expect(page.getByRole('button').all()).toHaveLength(2);
			await expectShown(context, 'Mountains');
		});

		it('moves to the next slide after each interval, wrapping at the end, and reports it', async () => {
			await hoverOutside();
			const advance = advanceableTimers();
			const context = await setup({ rotation, value: 'lakes' });

			advance(999);
			await expectShown(context, 'Lakes');
			advance(1);
			await expectShown(context, 'Forests');
			advance(1000);

			await expectShown(context, 'Mountains');
			expect(context.onchange.mock.calls).toEqual([['forests'], ['mountains']]);
		});

		it('gives a slide reached by a button the whole interval', async () => {
			await hoverOutside();
			const advance = advanceableTimers();
			const context = await setup({ rotation });
			advance(600);

			clickInPlace(context.next);
			advance(600);
			await expectShown(context, 'Lakes');
			advance(400);

			await expectShown(context, 'Forests');
		});

		it('puts its rotation control first, labelled to stop and controlling the slides', async () => {
			const context = await setup({ rotation });

			expect(page.getByRole('button').all()[0].element()).toBe(stop(context).element());
			await expect.element(stop(context)).toHaveAttribute('type', 'button');
			await expect.element(stop(context)).toHaveAttribute('aria-controls', slidesOf(context).id);
			await expect.element(stop(context)).not.toHaveAttribute('aria-pressed');
		});

		it('keeps the slides from announcing themselves while rotating', async () => {
			const context = await setup({ rotation });

			expect(slidesOf(context).getAttribute('aria-live')).toBe('off');
			await stop(context).click();

			expect(slidesOf(context).getAttribute('aria-live')).toBe('polite');
		});

		it('stops and restarts with the rotation control', async () => {
			await hoverOutside();
			const advance = advanceableTimers();
			const context = await setup({ rotation });

			clickInPlace(stop(context));
			advance(5000);
			await expectShown(context, 'Mountains');
			clickInPlace(start(context));
			advance(1000);

			await expectShown(context, 'Lakes');
			await expect.element(stop(context)).toBeVisible();
		});

		it('stops when keyboard focus enters, and stays stopped when it leaves', async () => {
			const advance = advanceableTimers();
			const context = await setup({ rotation: fast });
			const outside = await hoverOutside();

			await focusByTab(start(context));
			await userEvent.click(outside);

			expectStill(context, advance);
			await expect.element(start(context)).toBeVisible();
		});

		it('restarts from the rotation control with focus on it, keeping focus there', async () => {
			const context = await setup({ rotation: fast });
			await hoverOutside();
			await focusByTab(start(context));

			await userEvent.keyboard('{Enter}');

			await expect.element(stop(context)).toHaveFocus();
			await expectMoving(context);
		});

		it('stops again when keyboard focus moves on from the rotation control', async () => {
			const advance = advanceableTimers();
			const context = await setup({ rotation: fast });
			await hoverOutside();
			await focusByTab(start(context));
			await userEvent.keyboard('{Enter}');

			await userEvent.tab();

			await expect.element(context.previous).toHaveFocus();
			await expect.element(start(context)).toBeVisible();
			expectStill(context, advance);
		});

		it('stops when keyboard focus reaches content inside a slide', async () => {
			const advance = advanceableTimers();
			const context = await setup({ rotation: fast, slide: buttonSlide });
			const outside = await hoverOutside();
			await userEvent.click(outside);

			await userEvent.tab({ shift: true });

			const focused = page.elementLocator(document.activeElement!);
			await expect.element(focused).toHaveRole('button');
			expect(slidesOf(context).contains(focused.element())).toBe(true);
			await expect.element(start(context)).toBeVisible();
			expectStill(context, advance);
		});

		it('stops when a click focuses content inside a slide', async () => {
			const context = await setup({ rotation: fast, slide: buttonSlide });
			const outside = await hoverOutside();
			// Hovering pauses rotation, and the wait outlasts the fade, so one slide's button shows.
			await userEvent.hover(context.carousel);
			await wait(500);
			const advance = advanceableTimers();

			await page.getByRole('button', { name: /details$/ }).click();
			await userEvent.hover(outside);

			await expect.element(start(context)).toBeVisible();
			expectStill(context, advance);
		});

		it('stops when keyboard focus moves within it after a click', async () => {
			const advance = advanceableTimers();
			const context = await setup({ rotation: fast });
			const outside = await hoverOutside();
			await context.previous.click();

			await userEvent.tab();
			await userEvent.hover(outside);

			await expect.element(context.next).toHaveFocus();
			await expect.element(start(context)).toBeVisible();
			expectStill(context, advance);
		});

		it('pauses while the pointer is over it, and resumes once it leaves', async () => {
			const advance = advanceableTimers();
			const context = await setup({ rotation: fast });
			const outside = await hoverOutside();

			await userEvent.hover(context.carousel);
			expectStill(context, advance);
			await expect.element(stop(context)).toBeVisible();

			await userEvent.hover(outside);

			await expectMoving(context);
		});

		it('keeps rotating after a click moves focus onto a control', async () => {
			const context = await setup({ rotation: fast });
			const outside = await hoverOutside();

			await context.next.click();
			await userEvent.hover(outside);

			await expectMoving(context);
			await expect.element(stop(context)).toBeVisible();
		});

		it('stops with one click on the rotation control', async () => {
			const advance = advanceableTimers();
			const context = await setup({ rotation: fast });
			const outside = await hoverOutside();

			await stop(context).click();
			await userEvent.hover(outside);

			expectStill(context, advance);
			await expect.element(start(context)).toBeVisible();
		});

		it('stops on its timer once unmounted', async () => {
			await hoverOutside();
			const advance = advanceableTimers();
			const context = await setup({ rotation });

			await context.unmount();
			advance(5000);

			expect(context.onchange).not.toHaveBeenCalled();
		});
	});

	describe('right to left', () => {
		it('lays the controls out from the right, with chevrons pointing outward', async () => {
			rightToLeftPage();
			const context = await setup({ rotation });

			const [rotate, previous, next] = [
				context.button('Stop rotation'),
				context.previous,
				context.next
			].map((control) => rect(control.element()));
			expect(rotate.left).toBeGreaterThan(previous.left);
			expect(previous.left).toBeGreaterThan(next.left);
			for (const control of [context.previous, context.next]) {
				expect(getComputedStyle(control.element().firstElementChild!).scale).toBe('-1 1');
			}
		});

		it('keeps the chevrons as drawn in left-to-right text', async () => {
			const context = await setup();

			expect(getComputedStyle(context.previous.element().firstElementChild!).scale).toBe('none');
		});
	});

	it('draws a focus ring in the accent color on the focused control', async () => {
		const context = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await focusByTab(context.previous);

		const style = getComputedStyle(context.previous.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('tints a control on hover', async () => {
		const context = await setup();
		await hoverOutside();
		const background = () => getComputedStyle(context.next.element()).backgroundColor;
		const before = background();

		await userEvent.hover(context.next);

		expect(background()).not.toBe(before);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		const context = await setup({}, wrapper);

		expect(fontOf(context.slide('Mountains').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const context = await setup();
		const padding = () => getComputedStyle(context.next.element()).paddingTop;
		expect(padding()).toBe('8px');

		overrideToken('--ui-space-2', '12px');

		expect(padding()).toBe('12px');
	});

	it('colors its slides with the foreground token', async () => {
		const context = await setup();

		overrideToken('--ui-color-fg', 'oklch(20% 0.05 250)');

		expect(getComputedStyle(context.slide('Mountains').element()).color).toBe(
			'oklch(0.2 0.05 250)'
		);
	});
});

describe('Carousel attributes', () => {
	it('takes its name from a visible label through aria-labelledby', async () => {
		addToBody('<h2 id="landscapes-heading">Our landscapes</h2>');
		await setup({ label: undefined, 'aria-labelledby': 'landscapes-heading' });

		const carousel = page.getByRole('region');
		await expect.element(carousel).toHaveAccessibleName('Our landscapes');
		await expect.element(carousel).not.toHaveAttribute('aria-label');
	});

	it('merges a consumer class with its own and passes other attributes to the region', async () => {
		const { carousel } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem',
			id: 'landscapes',
			'data-testid': 'landscapes'
		});

		expect([...carousel.element().classList]).toEqual(expect.arrayContaining(['carousel', 'wide']));
		expect(carousel.element().classList).not.toContain('hidden');
		expect(getComputedStyle(carousel.element()).width).toBe('480px');
		await expect.element(carousel).toHaveAttribute('id', 'landscapes');
		await expect.element(carousel).toHaveAttribute('data-testid', 'landscapes');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.inline { display: inline-block }</style>');
		const { carousel } = await setup({ class: 'inline' });

		expect(getComputedStyle(carousel.element()).display).toBe('inline-block');
	});

	it('binds ref to the region', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Carousel, {
			label: 'Landscapes',
			slides,
			roleDescription: 'carousel',
			slideRoleDescription: 'slide',
			previousLabel: 'Previous slide',
			nextLabel: 'Next slide',
			slide: labelPanel,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('region', { name: 'Landscapes' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<CarouselProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'group' },
			// @ts-expect-error `aria-roledescription` is owned.
			{ 'aria-roledescription': 'gallery' },
			// @ts-expect-error `aria-label` is owned.
			{ 'aria-label': 'Other' }
		];
		const { carousel } = await setup(Object.assign({}, ...owned) as Partial<CarouselProps>);

		await expect.element(carousel).toHaveAttribute('aria-roledescription', 'carousel');
		await expect.element(carousel).toHaveAttribute('role', 'region');
		await expect.element(carousel).toHaveAttribute('aria-label', 'Landscapes');
	});

	it('runs consumer focus and pointer handlers alongside its own', async () => {
		const advance = advanceableTimers();
		const onfocusin = vi.fn();
		const onpointerenter = vi.fn();
		const onpointerleave = vi.fn();
		const context = await setup({
			rotation: fast,
			onfocusin,
			onpointerenter,
			onpointerleave
		});
		const outside = await hoverOutside();
		onpointerenter.mockClear();
		onpointerleave.mockClear();

		await userEvent.hover(context.next);
		expectStill(context, advance);
		await userEvent.hover(outside);
		await expectMoving(context);
		await focusByTab(context.button('Start rotation'));

		expect(onpointerenter).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		expect(onpointerleave).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('passes through handlers it does not use', async () => {
		const onkeydown = vi.fn();
		const context = await setup({ onkeydown });
		await focusByTab(context.previous);

		await userEvent.keyboard('a');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
	});

	it('does not submit its form from its controls', async () => {
		const { form, onsubmit } = formOnPage();
		const context = await setup({ pickerLabel: 'Choose a slide', rotation }, form);

		for (const control of page.getByRole('button').all()) await control.click();
		await context.tab('Lakes').click();
		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
	});
});
