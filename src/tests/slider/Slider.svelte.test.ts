import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Slider, type SliderProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	formEntries,
	formOnPage
} from '../fixtures/form.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { focusByTab } from '../fixtures/focus.js';
import { centerOf } from '../fixtures/on-top.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Slider>> = {}) {
	const onchange = vi.fn();
	const result = await render(Slider, {
		label: 'Volume',
		value: 40,
		onchange,
		style: 'width: 400px',
		...props
	});
	const slider = page.getByRole('slider', { name: 'Volume' });
	return { ...result, slider, onchange, ...parts(slider) };
}

/** The slider's unlabelled parts, reached from its thumb. */
function parts(slider: Locator) {
	const track = () => slider.element().parentElement!;
	const fill = () => track().querySelector('.fill')!;
	const root = () => slider.element().closest('.slider')!;
	return { track, fill, root };
}

const rect = (element: Element) => element.getBoundingClientRect();

/** The point `fraction` of the way along the inside of `track`, from its left or its bottom. */
function pointAlong(track: Element, fraction: number, orientation = 'horizontal') {
	const box = rect(track);
	const left = box.left + track.clientLeft;
	const top = box.top + track.clientTop;
	return orientation === 'vertical'
		? { x: box.left + box.width / 2, y: top + track.clientHeight * (1 - fraction) }
		: { x: left + track.clientWidth * fraction, y: box.top + box.height / 2 };
}

describe('Slider', () => {
	it('is a slider named by its label, with its value in the default range', async () => {
		const { slider } = await setup();

		await expect.element(slider).toHaveAccessibleName('Volume');
		await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
		await expect.element(slider).toHaveAttribute('aria-valuemin', '0');
		await expect.element(slider).toHaveAttribute('aria-valuemax', '100');
		await expect.element(slider).toHaveAttribute('aria-orientation', 'horizontal');
		await expect.element(slider).not.toHaveAttribute('aria-valuetext');
		await expect.element(page.getByText('Volume')).toBeVisible();
	});

	it('starts halfway along without a value, as a native range input does', async () => {
		const { slider } = await setup({ value: undefined, min: 0, max: 9, step: 2 });

		await expect.element(slider).toHaveAttribute('aria-valuenow', '4');
	});

	it('snaps its value to a step within its range', async () => {
		const { slider } = await setup({ value: 23, min: 10, max: 30, step: 5 });

		await expect.element(slider).toHaveAttribute('aria-valuenow', '25');
		await expect.element(slider).toHaveAttribute('aria-valuemin', '10');
		await expect.element(slider).toHaveAttribute('aria-valuemax', '30');
	});

	it('announces the last step that fits as its max', async () => {
		const { slider } = await setup({ value: 10, max: 10, step: 3 });

		await expect.element(slider).toHaveAttribute('aria-valuenow', '9');
		await expect.element(slider).toHaveAttribute('aria-valuemax', '9');
	});

	it('shows the value text and announces it in place of the number, following the value', async () => {
		const { slider } = await setup({ valueText: (value) => `${value}%` });

		await expect.element(slider).toHaveAttribute('aria-valuetext', '40%');
		await expect.element(page.getByText('40%')).toBeVisible();

		await focusByTab(slider);
		await userEvent.keyboard('{ArrowRight}');

		await expect.element(slider).toHaveAttribute('aria-valuetext', '41%');
		await expect.element(page.getByText('41%')).toBeVisible();
	});

	it('is in the tab order', async () => {
		const { slider } = await setup();

		await focusByTab(slider);
	});

	it('takes its name from a consumer aria-labelledby after its own label', async () => {
		addToBody('<p id="device">on this phone</p>');
		await setup({ 'aria-labelledby': 'device' });

		await expect.element(page.getByRole('slider')).toHaveAccessibleName('Volume on this phone');
	});

	it.each([
		['ArrowRight', '41'],
		['ArrowUp', '41'],
		['ArrowLeft', '39'],
		['ArrowDown', '39'],
		['PageUp', '50'],
		['PageDown', '30'],
		['Home', '0'],
		['End', '100']
	])('moves with %s', async (key, next) => {
		const { slider, onchange } = await setup();
		await focusByTab(slider);

		await userEvent.keyboard(`{${key}}`);

		await expect.element(slider).toHaveAttribute('aria-valuenow', next);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(Number(next));
	});

	it('moves by its step, and Page Up and Page Down by its page step', async () => {
		const { slider } = await setup({ step: 5, pageStep: 25 });
		await focusByTab(slider);

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(slider).toHaveAttribute('aria-valuenow', '45');

		await userEvent.keyboard('{PageUp}');
		await expect.element(slider).toHaveAttribute('aria-valuenow', '70');
	});

	it('reverses the left and right arrows in right-to-left text', async () => {
		rightToLeftPage();
		const { slider } = await setup();
		await focusByTab(slider);

		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(slider).toHaveAttribute('aria-valuenow', '41');

		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		await expect.element(slider).toHaveAttribute('aria-valuenow', '39');
	});

	it('does not fire onchange for a key that cannot move it further', async () => {
		const { slider, onchange } = await setup({ value: 100 });
		await focusByTab(slider);

		await userEvent.keyboard('{End}{ArrowRight}{PageUp}');

		await expect.element(slider).toHaveAttribute('aria-valuenow', '100');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('keeps the page from scrolling on the keys it handles', async () => {
		const scrolled = scrolledPage();
		const { slider } = await setup();
		await focusByTab(slider);
		const before = scrolled();

		await userEvent.keyboard('{ArrowDown}{ArrowRight}{PageDown}{End}{Home}');

		expect(scrolled()).toEqual(before);
		await expect.element(slider).toHaveAttribute('aria-valuenow', '0');
	});

	it('leaves Tab to the browser', async () => {
		const { slider } = await setup();
		addToBody('<button type="button">After</button>');
		await focusByTab(slider);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('writes the new value back through bind:value', async () => {
		let value: number | undefined = 40;
		await render(Slider, {
			label: 'Volume',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});
		const slider = page.getByRole('slider', { name: 'Volume' });
		await focusByTab(slider);

		await userEvent.keyboard('{ArrowUp}');

		expect(value).toBe(41);
	});

	it('follows a new value from the parent', async () => {
		const { slider, fill, track, rerender } = await setup();

		await rerender({ value: 70 });

		await expect.element(slider).toHaveAttribute('aria-valuenow', '70');
		expect(rect(fill()).width).toBeCloseTo(track().clientWidth * 0.7, 0);
	});

	it('moves to where the track is pressed, focusing the thumb', async () => {
		const { slider, track, onchange } = await setup();

		await commands.dragPointer([pointAlong(track(), 0.75)]);

		await expect.element(slider).toHaveAttribute('aria-valuenow', '75');
		await expect.element(slider).toHaveFocus();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(75);
	});

	it('moves with a drag, snapping to its step, and stops when released', async () => {
		const { slider, track, onchange } = await setup({ step: 10 });

		await commands.dragPointer([centerOf(slider.element()), pointAlong(track(), 0.62)]);
		await expect.element(slider).toHaveAttribute('aria-valuenow', '60');
		expect(onchange).toHaveBeenLastCalledWith(60);
		onchange.mockClear();

		await commands.movePointer([pointAlong(track(), 0.62), pointAlong(track(), 0.1)]);

		await expect.element(slider).toHaveAttribute('aria-valuenow', '60');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('keeps following a drag that leaves the track, stopping at its ends', async () => {
		// Narrow enough that the drag ends off the track but inside the test frame: Firefox drops a
		// pointer captured in the frame once it crosses the frame's edge.
		const { slider, track } = await setup({ style: 'width: 200px' });
		const end = pointAlong(track(), 1);

		await commands.dragPointer([centerOf(slider.element()), { x: end.x + 100, y: end.y + 80 }]);

		await expect.element(slider).toHaveAttribute('aria-valuenow', '100');
	});

	it('keeps touch drags from panning the page', async () => {
		const { track } = await setup();

		expect(getComputedStyle(track().parentElement!).touchAction).toBe('none');
	});

	it('measures a press inside the track’s border, where the fill and thumb sit', async () => {
		overrideToken('--ui-border-width', '40px');
		const { slider, track } = await setup();

		await commands.dragPointer([pointAlong(track(), 0.25)]);

		await expect.element(slider).toHaveAttribute('aria-valuenow', '25');
	});

	it('takes a press just beside the thin track', async () => {
		const { slider, track } = await setup();
		const point = pointAlong(track(), 0.2);

		await commands.dragPointer([{ x: point.x, y: rect(track()).top - 3 }]);

		await expect.element(slider).toHaveAttribute('aria-valuenow', '20');
	});

	it('measures a press from the right in right-to-left text', async () => {
		rightToLeftPage();
		const { slider, track } = await setup();

		await commands.dragPointer([pointAlong(track(), 0.25)]);

		await expect.element(slider).toHaveAttribute('aria-valuenow', '75');
	});

	it('ignores a press that a consumer onpointerdown on the thumb prevents', async () => {
		const onpointerdown = vi.fn((event: PointerEvent) => {
			event.preventDefault();
		});
		const { slider } = await setup({ onpointerdown });

		await commands.dragPointer([
			centerOf(slider.element()),
			pointAlong(parts(slider).track(), 0.9)
		]);

		expect(onpointerdown).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
	});

	it('places the thumb centred on its value and fills the track up to it', async () => {
		const { slider, fill, track } = await setup({ value: 15, min: 10, max: 30 });

		const at = pointAlong(track(), 0.25);
		expect(centerOf(slider.element()).x).toBeCloseTo(at.x, 0);
		expect(centerOf(slider.element()).y).toBeCloseTo(at.y, 0);
		expect(rect(fill()).width).toBeCloseTo(track().clientWidth / 4, 0);
		expect(rect(fill()).left).toBeCloseTo(rect(track()).left + track().clientLeft, 0);
	});

	it('keeps the thumb inside the slider at either end', async () => {
		const { slider, root, rerender } = await setup({ value: 0 });
		expect(rect(slider.element()).left).toBeGreaterThanOrEqual(rect(root()).left);

		await rerender({ value: 100 });

		expect(rect(slider.element()).right).toBeLessThanOrEqual(rect(root()).right);
	});

	it('puts the label at the start, the value text at the end and the track below', async () => {
		const result = await setup({ valueText: (value) => `${value}%` });
		const root = rect(result.root());
		const label = rect(page.getByText('Volume').element());
		const value = rect(page.getByText('40%').element());

		expect(label.left).toBe(root.left);
		expect(value.right).toBe(root.right);
		expect(rect(result.slider.element()).top).toBeGreaterThanOrEqual(label.bottom);
	});

	it('mirrors its layout and fills from the right in right-to-left text', async () => {
		rightToLeftPage();
		const result = await setup({ valueText: (value) => `${value}%` });
		const { fill, track, slider } = result;
		const root = rect(result.root());

		expect(rect(page.getByText('Volume').element()).right).toBe(root.right);
		expect(rect(page.getByText('40%').element()).left).toBe(root.left);
		expect(rect(fill()).right).toBeCloseTo(rect(track()).right - track().clientLeft, 0);
		expect(rect(fill()).width).toBeCloseTo(track().clientWidth * 0.4, 0);
		expect(centerOf(slider.element()).x).toBeCloseTo(pointAlong(track(), 0.6).x, 0);
	});

	it('is at least 16rem wide by default', async () => {
		const { root } = await setup({ style: undefined });

		expect(rect(root()).width).toBe(256);
	});

	describe('vertical', () => {
		it('stands upright, filling up from the bottom', async () => {
			const { slider, fill, track } = await setup({ orientation: 'vertical', value: 25 });

			await expect.element(slider).toHaveAttribute('aria-orientation', 'vertical');
			expect(track().clientHeight).toBeGreaterThan(track().clientWidth);
			expect(rect(fill()).height).toBeCloseTo(track().clientHeight / 4, 0);
			expect(rect(fill()).bottom).toBeCloseTo(rect(track()).bottom - track().clientTop, 0);
			const at = pointAlong(track(), 0.25, 'vertical');
			expect(centerOf(slider.element()).x).toBeCloseTo(at.x, 0);
			expect(centerOf(slider.element()).y).toBeCloseTo(at.y, 0);
		});

		it('takes its length from --slider-block-size', async () => {
			const { track } = await setup({
				orientation: 'vertical',
				style: '--slider-block-size: 20rem'
			});

			expect(rect(track()).height).toBe(320);
		});

		it('moves to where the track is pressed, measured up from the bottom', async () => {
			const { slider, track } = await setup({ orientation: 'vertical' });

			await commands.dragPointer([pointAlong(track(), 0.8, 'vertical')]);

			await expect.element(slider).toHaveAttribute('aria-valuenow', '80');
		});

		it('moves up with the up arrow', async () => {
			const { slider } = await setup({ orientation: 'vertical' });
			await focusByTab(slider);

			await userEvent.keyboard('{ArrowUp}');

			await expect.element(slider).toHaveAttribute('aria-valuenow', '41');
		});

		it('keeps Right Arrow increasing in right-to-left text', async () => {
			rightToLeftPage();
			const { slider } = await setup({ orientation: 'vertical' });
			await focusByTab(slider);

			await userEvent.keyboard('{ArrowRight}');

			await expect.element(slider).toHaveAttribute('aria-valuenow', '41');
		});
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { slider } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(slider).toHaveAttribute('aria-disabled', 'true');
			await expect.element(slider).not.toHaveAttribute('tabindex');
		});

		it('ignores the pointer', async () => {
			const { slider, track, onchange } = await setup({ disabled: true });

			await commands.dragPointer([pointAlong(track(), 0.9)]);

			await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
			await expect.element(slider).not.toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('ignores keys while focused', async () => {
			const { slider, rerender, onchange } = await setup();
			await focusByTab(slider);

			await rerender({ disabled: true });
			// Firefox keeps focus on a thumb that stops being focusable, so keys still reach it there;
			// Chromium blurs it. Dispatching on the thumb reaches the handler in every engine.
			for (const key of ['ArrowRight', 'End']) {
				slider.element().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
			}

			await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('ignores a press with a button other than the primary one', async () => {
			const { slider, track, onchange } = await setup();

			await commands.dragPointer([pointAlong(track(), 0.9)], 'middle');

			await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('fades out', async () => {
			const { track } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(track().parentElement!).opacity).toBe('0.3');
		});
	});

	it('draws the fill and thumb ring in the accent color inside a bordered track', async () => {
		const { slider, fill, track } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');

		expect(getComputedStyle(fill()).backgroundColor).toBe('oklch(0.5 0.2 140)');
		expect(getComputedStyle(slider.element()).borderTopColor).toBe('oklch(0.5 0.2 140)');
		const trackStyle = getComputedStyle(track());
		expect(trackStyle.borderTopStyle).toBe('solid');
		expect(trackStyle.borderTopColor).toBe('oklch(0.6 0.1 30)');
	});

	it('shows a focus ring in the accent color when focused from the keyboard', async () => {
		const { slider } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await focusByTab(slider);

		const style = getComputedStyle(slider.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('draws the fill in the system highlight color in forced colors mode', async () => {
		await forceColors();
		const { fill } = await setup();

		expect(getComputedStyle(fill()).backgroundColor).toBe(systemColors('Highlight')[0]);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Slider, { target: wrapper, props: { label: 'Volume' } });

		expect(fontOf(page.getByText('Volume').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { slider, track } = await setup();
		expect(getComputedStyle(track()).borderTopLeftRadius).toBe('4px');
		expect(rect(slider.element()).width).toBe(16);

		overrideToken('--ui-radius-sm', '8px');
		overrideToken('--ui-space-4', '24px');

		expect(getComputedStyle(track()).borderTopLeftRadius).toBe('8px');
		expect(rect(slider.element()).width).toBe(24);
	});
});

describe('Slider attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { slider, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('slider', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(slider).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the thumb only', async () => {
		const { slider, root } = await setup({
			name: 'volume',
			'data-testid': 'volume',
			title: 'Alert volume'
		});

		await expect.element(slider).toHaveAttribute('data-testid', 'volume');
		await expect.element(slider).toHaveAttribute('title', 'Alert volume');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(root().querySelector('input[type="hidden"]')).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the thumb', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Slider, {
			label: 'Volume',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('slider').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<SliderProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'spinbutton' },
			// @ts-expect-error `tabindex` is owned.
			{ tabindex: -1 },
			// @ts-expect-error `aria-valuenow` is owned.
			{ 'aria-valuenow': 90 },
			// @ts-expect-error `aria-valuemin` is owned.
			{ 'aria-valuemin': 50 },
			// @ts-expect-error `aria-valuemax` is owned.
			{ 'aria-valuemax': 95 },
			// @ts-expect-error `aria-valuetext` is owned.
			{ 'aria-valuetext': 'loud' },
			// @ts-expect-error `aria-orientation` is owned.
			{ 'aria-orientation': 'vertical' },
			// @ts-expect-error `aria-disabled` is owned.
			{ 'aria-disabled': 'true' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		const { slider } = await setup(Object.assign({}, ...owned) as Partial<SliderProps>);

		await expect.element(slider).toHaveAttribute('tabindex', '0');
		await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
		await expect.element(slider).toHaveAttribute('aria-valuemin', '0');
		await expect.element(slider).toHaveAttribute('aria-valuemax', '100');
		await expect.element(slider).toHaveAttribute('aria-orientation', 'horizontal');
		await expect.element(slider).not.toHaveAttribute('aria-valuetext');
		await expect.element(slider).not.toHaveAttribute('aria-disabled');
		await expect.element(slider).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the thumb, keeping the label linked', async () => {
		const { slider } = await setup({ id: 'alert-volume' });

		await expect.element(slider).toHaveAttribute('id', 'alert-volume');
		await expect.element(slider).toHaveAccessibleName('Volume');
	});

	it('runs a consumer onkeydown alongside its own', async () => {
		const onkeydown = vi.fn();
		const { slider } = await setup({ onkeydown });
		await focusByTab(slider);
		onkeydown.mockClear();

		await userEvent.keyboard('{ArrowRight}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		await expect.element(slider).toHaveAttribute('aria-valuenow', '41');
	});

	it('skips its own handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			event.preventDefault();
		});
		const { slider } = await setup({ onkeydown });
		await focusByTab(slider);

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { slider } = await setup({ onfocus });

		await focusByTab(slider);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('Slider in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof Slider>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(Slider, {
			target: form,
			props: { label: 'Volume', name: 'volume', value: 40, onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const slider = page.getByRole('slider', { name: 'Volume' });
		const entries = () => formEntries(form);
		return { form, slider, onchange, onsubmit, entries, unmount };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Applies to alerts.', error: 'Too loud.' },
			'Applies to alerts. Too loud.',
			true
		],
		['description only', { description: 'Applies to alerts.' }, 'Applies to alerts.', false],
		['error only', { error: 'Too loud.' }, 'Too loud.', true]
	])('links the %s to the thumb', async (_, props, description, invalid) => {
		const { slider } = await setupInForm(props);

		await expect.element(slider).toHaveAccessibleDescription(description);
		for (const text of [props.description, props.error].filter((part) => part !== undefined)) {
			expect(page.getByText(text).element().closest('[aria-live]')).toBeNull();
		}
		if (invalid) await expect.element(slider).toHaveAttribute('aria-invalid', 'true');
		else await expect.element(slider).not.toHaveAttribute('aria-invalid');
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="quiet">Quiet hours mute it.</p>');
		const { slider } = await setupInForm({
			description: 'Applies to alerts.',
			error: 'Too loud.',
			'aria-describedby': 'quiet'
		});

		await expect
			.element(slider)
			.toHaveAccessibleDescription('Applies to alerts. Too loud. Quiet hours mute it.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { slider } = await setupInForm();

		await expect.element(slider).not.toHaveAttribute('aria-describedby');
		await expect.element(slider).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, thumb and error in that order', async () => {
		const { slider } = await setupInForm({ description: 'Applies to alerts.', error: 'Too loud.' });
		const order = [
			page.getByText('Volume', { exact: true }),
			page.getByText('Applies to alerts.'),
			slider,
			page.getByText('Too loud.')
		].map((part) => part.element());

		for (const [index, part] of order.slice(1).entries()) {
			expect(order[index].compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
				Node.DOCUMENT_POSITION_FOLLOWING
			);
		}
	});

	it('draws the track border with --ui-color-danger given an error', async () => {
		const { slider } = await setupInForm({ error: 'Too loud.' });
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(parts(slider).track()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its snapped value under its name', async () => {
		const { entries } = await setupInForm({ value: 43, step: 5 });

		expect(entries()).toEqual([['volume', '45']]);
	});

	it('submits the newly chosen value', async () => {
		const { slider, entries } = await setupInForm();
		await focusByTab(slider);

		await userEvent.keyboard('{PageUp}');

		expect(entries()).toEqual([['volume', '50']]);
	});

	it('submits the value halfway along without one', async () => {
		const { entries } = await setupInForm({ value: undefined });

		expect(entries()).toEqual([['volume', '50']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ disabled: true });

		expect(entries()).toEqual([]);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Too loud.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { slider, onchange, entries } = await setupInForm();
		await focusByTab(slider);
		await userEvent.keyboard('{End}');
		onchange.mockClear();

		await clickReset();

		await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
		await expect.poll(entries).toEqual([['volume', '40']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(40);
	});

	it('does not report a reset with nothing changed', async () => {
		const { slider, onchange, entries } = await setupInForm();

		await clickReset();
		await afterReset();

		await expect.element(slider).toHaveAttribute('aria-valuenow', '40');
		expect(entries()).toEqual([['volume', '40']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, slider, onchange, unmount } = await setupInForm();
		await focusByTab(slider);
		await userEvent.keyboard('{End}');
		onchange.mockClear();
		const hidden = form.querySelector('input[type="hidden"]')!;
		await unmount();
		form.append(hidden);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, slider, onchange } = await setupInForm();
		await focusByTab(slider);
		await userEvent.keyboard('{End}');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(slider).toHaveAttribute('aria-valuenow', '100');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm();
		form.id = 'settings';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(Slider, {
			target: outside,
			props: { label: 'Brightness', name: 'brightness', form: 'settings', value: 70, onchange }
		});
		expect(entries()).toEqual([
			['volume', '40'],
			['brightness', '70']
		]);
		const brightness = page.getByRole('slider', { name: 'Brightness' });
		await commands.dragPointer([pointAlong(parts(brightness).track(), 0.2)]);
		onchange.mockClear();

		await clickReset();

		await expect.element(brightness).toHaveAttribute('aria-valuenow', '70');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(70);
	});
});
