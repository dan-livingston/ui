import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { ColorPicker, type ColorPickerProps } from '#lib';
import { hexOf, oklchOf, pureHue } from '#lib/color-picker/color-picker.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { focusByTab } from '../fixtures/focus.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	formEntries,
	formOnPage
} from '../fixtures/form.js';
import { centerOf } from '../fixtures/on-top.js';
import { innerRect, pointAlong, rect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { parseOklch } from '../fixtures/oklch.js';
import { forceColors, resolvedColor, resolvedOklch } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

// #3366cc is hue 220, saturation 75 and brightness 80.
const blue = '#3366cc';

/** The labels and value text every picker here needs. */
const texts = {
	label: 'Accent',
	areaLabel: 'Saturation and brightness',
	hueLabel: 'Hue',
	hexLabel: 'Hex',
	areaValueText: (saturation: number, brightness: number) => `${saturation}%, ${brightness}%`,
	hueValueText: (degrees: number) => `${degrees} degrees`
};

async function setup(props: Partial<ComponentProps<typeof ColorPicker>> = {}) {
	const onchange = vi.fn();
	const result = await render(ColorPicker, {
		...texts,
		value: blue,
		onchange,
		style: 'width: 320px',
		...props
	});
	return { ...result, onchange, ...controls() };
}

/** A picker named `accent` in a form with Reset and Submit buttons. */
async function setupInForm(props: Partial<ComponentProps<typeof ColorPicker>> = {}) {
	const { form, onsubmit } = formOnPage();
	const onchange = vi.fn();
	const { unmount } = await render(ColorPicker, {
		target: form,
		props: {
			...texts,
			name: 'accent',
			value: blue,
			onchange,
			...props
		}
	});
	addFormButtons(form, 'reset', 'submit');
	const entries = () => formEntries(form);
	return { form, onchange, onsubmit, entries, unmount, ...controls() };
}

/** The picker's controls, by role, and its unlabelled parts, reached from them. */
function controls() {
	const group = page.getByRole('group', { name: 'Accent' });
	const area = page.getByRole('slider', { name: 'Saturation and brightness' });
	const hue = page.getByRole('slider', { name: 'Hue' });
	const hex = page.getByRole('textbox', { name: 'Hex' });
	const areaBox = () => area.element().parentElement!;
	const hueTrack = () => hue.element().parentElement!;
	const swatch = () => hex.element().parentElement!.querySelector('.swatch')!;
	const root = () => group.element().closest('.color-picker')!;
	return { group, area, hue, hex, areaBox, hueTrack, swatch, root };
}

/** The point at `saturation` and `brightness` percent inside `area`, measured from its left and bottom. */
function pointIn(area: Element, saturation: number, brightness: number) {
	const inner = innerRect(area);
	return {
		x: inner.left + (inner.width * saturation) / 100,
		y: inner.bottom - (inner.height * brightness) / 100
	};
}

/**
 * The area's background as the browser computes it: brightness falling to black toward the bottom,
 * over saturation falling to white toward the inline start, at `angle`.
 */
const areaShading = (angle: string) =>
	`linear-gradient(to top, oklch(0 0 none), rgba(0, 0, 0, 0)), linear-gradient(${angle}, oklch(1 0 none), rgba(0, 0, 0, 0))`;

/**
 * The hue track's background as the browser computes it: every HSV hue once round, red to red,
 * toward `angle`, so the hues line up with the slider's degrees.
 */
const hueSweep = (angle: string) =>
	`linear-gradient(${angle} in hsl longer hue, oklch(0.628 0.2577 29.23), oklch(0.628 0.2577 29.23))`;

/** The text the hex field shows. */
const shownHex = (hex: Locator) => (hex.element() as HTMLInputElement).value;

const hsv = (hue: number, saturation: number, brightness: number) =>
	hexOf({ hue, saturation, brightness });

/**
 * Expects the area to announce about `saturation` and `brightness`, within the percent that
 * rounding a pointer to the test frame's pixels can move it.
 */
async function expectAreaNear(area: Locator, saturation: number, brightness: number) {
	const values = () => area.element().getAttribute('aria-valuetext')!.split(', ').map(parseFloat);
	await expect
		.poll(() => values().map((value, index) => Math.abs(value - [saturation, brightness][index])))
		.toEqual([
			expect.toSatisfy((gap: number) => gap <= 1),
			expect.toSatisfy((gap: number) => gap <= 1)
		]);
}

/** Expects the hue slider at about `degrees`, within the degree that pointer rounding can move it. */
async function expectHueNear(hue: Locator, degrees: number) {
	await expect
		.poll(() => Math.abs(Number(hue.element().getAttribute('aria-valuenow')) - degrees))
		.toBeLessThanOrEqual(1);
}

/** Expects the area to announce `saturation` and `brightness`, as it does without value text. */
async function expectArea(area: Locator, saturation: number, brightness: number) {
	await expect.element(area).toHaveAttribute('aria-valuenow', String(saturation));
	await expect.element(area).toHaveAttribute('aria-valuetext', `${saturation}%, ${brightness}%`);
}

describe('ColorPicker', () => {
	it('lays out and frames its control as every field does', async () => {
		const { hex } = await setup({ style: undefined });

		expectFieldLayout(hex.element().closest('.color-picker')!);
		expectFieldFrame(hex.element());
	});

	it('is a group named by its label, around the area, the hue slider and the hex field', async () => {
		const { group, area, hue, hex } = await setup();

		await expect.element(group).toBeVisible();
		await expect.element(page.getByText('Accent')).toBeVisible();
		await expectArea(area, 75, 80);
		await expect.element(area).toHaveAttribute('aria-valuemin', '0');
		await expect.element(area).toHaveAttribute('aria-valuemax', '100');
		await expect.element(hue).toHaveAttribute('aria-valuenow', '220');
		await expect.element(hue).toHaveAttribute('aria-valuemin', '0');
		await expect.element(hue).toHaveAttribute('aria-valuemax', '360');
		await expect.element(hue).toHaveAttribute('aria-orientation', 'horizontal');
		await expect.element(hue).toHaveAttribute('aria-valuetext', '220 degrees');
		await expect.element(hex).toHaveValue(blue);
		for (const control of [area, hue, hex]) {
			expect(group.element().contains(control.element())).toBe(true);
		}
	});

	it('announces the area and the hue through their value text functions, following the value', async () => {
		const { area, hue } = await setup({
			areaValueText: (saturation, brightness) => `${saturation} saturation, ${brightness} bright`,
			hueValueText: (degrees) => `hue ${degrees}`
		});
		await expect.element(area).toHaveAttribute('aria-valuetext', '75 saturation, 80 bright');
		await expect.element(hue).toHaveAttribute('aria-valuetext', 'hue 220');

		await focusByTab(area);
		await userEvent.keyboard('{ArrowUp}');
		await userEvent.tab();
		await userEvent.keyboard('{ArrowRight}');

		await expect.element(area).toHaveAttribute('aria-valuetext', '75 saturation, 81 bright');
		await expect.element(hue).toHaveAttribute('aria-valuetext', 'hue 221');
	});

	it('takes the area, the hue slider and the hex field in that tab order', async () => {
		const { area, hue, hex } = await setup();

		await focusByTab(area);
		await userEvent.tab();
		await expect.element(hue).toHaveFocus();
		await userEvent.tab();
		await expect.element(hex).toHaveFocus();
	});

	it('reads a short or capitalized value as six lowercase digits', async () => {
		const { hex, area } = await setup({ value: '#36C' });

		await expect.element(hex).toHaveValue(blue);
		await expectArea(area, 75, 80);
	});

	it('falls back to black for a value that is no hex color, as a native color input does', async () => {
		const { hex, area } = await setup({ value: 'blue' });

		await expect.element(hex).toHaveValue('#000000');
		await expectArea(area, 0, 0);
	});

	it('takes the group’s name from a consumer aria-labelledby after its own label', async () => {
		addToBody('<p id="theme">for the dark theme</p>');
		await setup({ 'aria-labelledby': 'theme' });

		await expect
			.element(page.getByRole('group', { name: 'Accent for the dark theme' }))
			.toBeVisible();
	});

	describe('area', () => {
		it.each([
			['ArrowRight', 76, 80],
			['ArrowLeft', 74, 80],
			['ArrowUp', 75, 81],
			['ArrowDown', 75, 79],
			['PageUp', 75, 90],
			['PageDown', 75, 70],
			['Home', 0, 80],
			['End', 100, 80]
		])('moves with %s', async (key, saturation, brightness) => {
			const { area, onchange } = await setup();
			await focusByTab(area);

			await userEvent.keyboard(`{${key}}`);

			await expectArea(area, saturation, brightness);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(hsv(220, saturation, brightness));
		});

		it('reverses the left and right arrows in right-to-left text', async () => {
			rightToLeftPage();
			const { area } = await setup();
			await focusByTab(area);

			await userEvent.keyboard('{ArrowLeft}');
			await expectArea(area, 76, 80);

			await userEvent.keyboard('{ArrowRight}{ArrowRight}');
			await expectArea(area, 74, 80);
		});

		it('does not fire onchange for a key that cannot move it further', async () => {
			const { area, onchange } = await setup({ value: '#ff0000' });
			await focusByTab(area);

			await userEvent.keyboard('{End}{ArrowRight}{ArrowUp}{PageUp}');

			await expectArea(area, 100, 100);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const scrolled = scrolledPage();
			const { area } = await setup();
			await focusByTab(area);
			const before = scrolled();

			await userEvent.keyboard('{ArrowDown}{ArrowRight}{PageDown}{End}{Home}{ArrowUp}{ArrowLeft}');

			expect(scrolled()).toEqual(before);
			await expectArea(area, 0, 70);
		});

		it('moves to where it is pressed, focusing its thumb', async () => {
			const { area, hue, areaBox, hex, onchange } = await setup();

			await commands.dragPointer([pointIn(areaBox(), 25, 60)]);

			await expectAreaNear(area, 25, 60);
			await expect.element(area).toHaveFocus();
			await expect.element(hue).toHaveAttribute('aria-valuenow', '220');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(shownHex(hex));
		});

		it('keeps the hue of a gray when pressed', async () => {
			const { area, hue, areaBox, hex, onchange } = await setup();
			await focusByTab(area);
			await userEvent.keyboard('{Home}');
			onchange.mockClear();

			await commands.dragPointer([pointIn(areaBox(), 80, 80)]);

			await expect.element(hue).toHaveAttribute('aria-valuenow', '220');
			const [, saturation, brightness] = /(\d+)%, (\d+)%/
				.exec(area.element().getAttribute('aria-valuetext')!)!
				.map(Number);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(hsv(220, saturation, brightness));
			await expect.element(hex).toHaveValue(hsv(220, saturation, brightness));
		});

		it('moves with a drag, and stops when released', async () => {
			const { area, areaBox, hex, onchange } = await setup();

			await commands.dragPointer([centerOf(area.element()), pointIn(areaBox(), 40, 30)]);
			await expectAreaNear(area, 40, 30);
			const dropped = shownHex(hex);
			expect(onchange).toHaveBeenLastCalledWith(dropped);
			onchange.mockClear();

			await commands.movePointer([pointIn(areaBox(), 40, 30), pointIn(areaBox(), 90, 90)]);

			await expect.element(hex).toHaveValue(dropped);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('keeps following a drag that leaves it, stopping at its edges', async () => {
			const { area, areaBox } = await setup();
			const corner = pointIn(areaBox(), 100, 0);

			await commands.dragPointer([
				centerOf(area.element()),
				{ x: corner.x + 60, y: corner.y + 40 }
			]);

			await expectArea(area, 100, 0);
		});

		it('measures a press from the right in right-to-left text', async () => {
			rightToLeftPage();
			const { area, areaBox } = await setup();

			await commands.dragPointer([pointIn(areaBox(), 25, 60)]);

			await expectAreaNear(area, 75, 60);
		});

		it('ignores a press with a button other than the primary one', async () => {
			const { area, areaBox, onchange } = await setup();

			await commands.dragPointer([pointIn(areaBox(), 10, 10)], 'middle');

			await expectArea(area, 75, 80);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('keeps touch drags from panning the page', async () => {
			const { areaBox } = await setup();

			expect(getComputedStyle(areaBox()).touchAction).toBe('none');
		});

		it('keeps the hue of a gray it moves to, and returns to it', async () => {
			const { area, hue, onchange } = await setup();
			await focusByTab(area);

			await userEvent.keyboard('{Home}');
			await expect.element(hue).toHaveAttribute('aria-valuenow', '220');
			await userEvent.keyboard('{End}');

			expect(onchange.mock.calls).toEqual([['#cccccc'], [hsv(220, 100, 80)]]);
		});

		it('keeps its saturation through black', async () => {
			const { area, onchange } = await setup();
			await focusByTab(area);

			for (let step = 0; step < 8; step++) await userEvent.keyboard('{PageDown}');
			expect(onchange).toHaveBeenLastCalledWith('#000000');
			await expectArea(area, 75, 0);

			await userEvent.keyboard('{PageUp}');
			expect(onchange).toHaveBeenLastCalledWith(hsv(220, 75, 10));
		});
	});

	describe('hue', () => {
		it.each([
			['ArrowRight', 221],
			['ArrowUp', 221],
			['ArrowLeft', 219],
			['ArrowDown', 219],
			['PageUp', 256],
			['PageDown', 184],
			['Home', 0],
			['End', 360]
		])('moves with %s, keeping saturation and brightness', async (key, degrees) => {
			const { area, hue, onchange } = await setup();
			await focusByTab(area);
			await userEvent.tab();

			await userEvent.keyboard(`{${key}}`);

			await expect.element(hue).toHaveAttribute('aria-valuenow', String(degrees));
			await expectArea(area, 75, 80);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(hsv(degrees, 75, 80));
		});

		it('reverses the left and right arrows in right-to-left text', async () => {
			rightToLeftPage();
			const { area, hue } = await setup();
			await focusByTab(area);
			await userEvent.tab();

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(hue).toHaveAttribute('aria-valuenow', '221');

			await userEvent.keyboard('{ArrowRight}{ArrowRight}');
			await expect.element(hue).toHaveAttribute('aria-valuenow', '219');
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const scrolled = scrolledPage();
			const { area, hue } = await setup();
			await focusByTab(area);
			await userEvent.tab();
			const before = scrolled();

			await userEvent.keyboard('{ArrowDown}{ArrowRight}{PageDown}{End}{Home}');

			expect(scrolled()).toEqual(before);
			await expect.element(hue).toHaveAttribute('aria-valuenow', '0');
		});

		it('moves to where its track is pressed, focusing its thumb', async () => {
			const { hue, hueTrack, hex, onchange } = await setup();

			await commands.dragPointer([pointAlong(hueTrack(), 0.5)]);

			await expectHueNear(hue, 180);
			await expect.element(hue).toHaveFocus();
			const degrees = Number(hue.element().getAttribute('aria-valuenow'));
			expect(onchange).toHaveBeenCalledExactlyOnceWith(hsv(degrees, 75, 80));
			await expect.element(hex).toHaveValue(hsv(degrees, 75, 80));
		});

		it.each([
			['start', -4, 0],
			['end', 4, 360]
		])('takes a press just past the track’s %s', async (_, offset, degrees) => {
			const { hue, hueTrack } = await setup();
			const inner = innerRect(hueTrack());
			const x = offset < 0 ? inner.left + offset : inner.right + offset;

			await commands.dragPointer([{ x, y: inner.top + inner.height / 2 }]);

			await expect.element(hue).toHaveAttribute('aria-valuenow', String(degrees));
		});

		it('moves with a drag, and stops when released', async () => {
			const { hue, hueTrack, hex, onchange } = await setup();

			await commands.dragPointer([centerOf(hue.element()), pointAlong(hueTrack(), 0.3)]);
			await expectHueNear(hue, 108);
			const dropped = shownHex(hex);
			const degrees = hue.element().getAttribute('aria-valuenow');
			onchange.mockClear();

			await commands.movePointer([pointAlong(hueTrack(), 0.3), pointAlong(hueTrack(), 0.9)]);

			await expect.element(hue).toHaveAttribute('aria-valuenow', degrees!);
			await expect.element(hex).toHaveValue(dropped);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('moves with a drag that leaves the track, stopping at its end', async () => {
			const { hue, hueTrack } = await setup();
			const end = pointAlong(hueTrack(), 1);

			await commands.dragPointer([centerOf(hue.element()), { x: end.x + 60, y: end.y + 40 }]);

			await expect.element(hue).toHaveAttribute('aria-valuenow', '360');
		});

		it('measures a press from the right in right-to-left text', async () => {
			rightToLeftPage();
			const { hue, hueTrack } = await setup();

			await commands.dragPointer([pointAlong(hueTrack(), 0.25)]);

			await expectHueNear(hue, 270);
		});

		it('keeps touch drags from panning the page', async () => {
			const { hueTrack } = await setup();

			expect(getComputedStyle(hueTrack().parentElement!).touchAction).toBe('none');
		});

		it('moves for a gray without changing the value, and the area takes the new hue', async () => {
			const { area, hue, areaBox, onchange } = await setup({ value: '#000000' });
			await focusByTab(area);
			await userEvent.tab();

			await userEvent.keyboard('{End}');

			await expect.element(hue).toHaveAttribute('aria-valuenow', '360');
			expect(onchange).not.toHaveBeenCalled();
			await userEvent.keyboard('{PageDown}');
			expect(getComputedStyle(areaBox()).backgroundColor).toBe(
				resolvedColor(oklchOf(pureHue(324)))
			);
		});
	});

	describe('hex field', () => {
		it('takes a typed color when left, as six lowercase digits', async () => {
			const { hex, area, hue, onchange } = await setup();

			await hex.fill('F0A');
			await userEvent.tab();

			await expect.element(hex).toHaveValue('#ff00aa');
			expect(onchange).toHaveBeenCalledExactlyOnceWith('#ff00aa');
			await expectArea(area, 100, 100);
			await expect.element(hue).toHaveAttribute('aria-valuenow', '320');
		});

		it('takes a typed color on Enter, without submitting the form', async () => {
			const { hex, onchange, onsubmit, entries } = await setupInForm();

			await hex.fill('#0d9488');
			await userEvent.keyboard('{Enter}');

			expect(onchange).toHaveBeenCalledExactlyOnceWith('#0d9488');
			await expect.element(hex).toHaveFocus();
			expect(onsubmit).not.toHaveBeenCalled();
			expect(entries()).toEqual([['accent', '#0d9488']]);
		});

		it('submits the form on Enter once it shows the value', async () => {
			const { hex, onsubmit } = await setupInForm();
			await hex.click();

			await userEvent.keyboard('{Enter}');

			expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		});

		it('reverts text that is no hex color on Enter, without submitting the form', async () => {
			const { hex, onchange, onsubmit } = await setupInForm();

			await hex.fill('teal');
			await userEvent.keyboard('{Enter}');

			await expect.element(hex).toHaveValue(blue);
			expect(onsubmit).not.toHaveBeenCalled();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('reverts text that is no hex color when left', async () => {
			const { hex, onchange } = await setup();

			await hex.fill('teal');
			await userEvent.tab();

			await expect.element(hex).toHaveValue(blue);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('reverts empty text when left, since it always holds a color', async () => {
			const { hex, onchange } = await setup();

			await hex.fill('');
			await userEvent.tab();

			await expect.element(hex).toHaveValue(blue);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('rewrites the same color typed another way without reporting a change', async () => {
			const { hex, onchange } = await setup();

			await hex.fill('36C');
			await userEvent.tab();

			await expect.element(hex).toHaveValue(blue);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('keeps the hue for a gray typed in', async () => {
			const { hex, hue } = await setup();

			await hex.fill('#808080');
			await userEvent.tab();

			await expect.element(hue).toHaveAttribute('aria-valuenow', '220');
		});

		it('follows the color the sliders pick', async () => {
			const { area, hex } = await setup();
			await focusByTab(area);

			await userEvent.keyboard('{End}');

			await expect.element(hex).toHaveValue(hsv(220, 100, 80));
		});
	});

	it('writes the new value back through bind:value', async () => {
		let value: string | undefined = blue;
		await render(ColorPicker, {
			...texts,
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});
		const { area } = controls();
		await focusByTab(area);

		await userEvent.keyboard('{ArrowUp}');

		expect(value).toBe(hsv(220, 75, 81));
	});

	it('follows a new value from the parent', async () => {
		const { area, hue, hex, rerender } = await setup();

		await rerender({ value: '#0d9488' });

		await expect.element(hex).toHaveValue('#0d9488');
		await expect.element(hue).toHaveAttribute('aria-valuenow', '175');
		await expectArea(area, 91, 58);
	});

	it('keeps the hue the user picked when the parent sets a gray', async () => {
		const { area, hue, rerender } = await setup();
		await focusByTab(area);
		await userEvent.tab();
		await userEvent.keyboard('{ArrowRight}');

		await rerender({ value: '#808080' });

		await expect.element(hue).toHaveAttribute('aria-valuenow', '221');
		await expectArea(area, 0, 50);
	});

	it('places the area thumb at its saturation and brightness, and the hue thumb along the track', async () => {
		const { area, hue, areaBox, hueTrack } = await setup();

		const at = pointIn(areaBox(), 75, 80);
		expect(centerOf(area.element()).x).toBeCloseTo(at.x, 0);
		expect(centerOf(area.element()).y).toBeCloseTo(at.y, 0);
		const along = pointAlong(hueTrack(), 220 / 360);
		expect(centerOf(hue.element()).x).toBeCloseTo(along.x, 0);
		expect(centerOf(hue.element()).y).toBeCloseTo(along.y, 0);
	});

	it('stacks the label, area, hue track and hex field, the swatch at the field’s start', async () => {
		const { areaBox, hueTrack, hex, swatch, root } = await setup();
		const label = rect(page.getByText('Accent').element());

		expect(rect(areaBox()).top).toBeGreaterThanOrEqual(label.bottom);
		expect(rect(hueTrack()).top).toBeGreaterThan(rect(areaBox()).bottom);
		expect(rect(hex.element()).top).toBeGreaterThan(rect(hueTrack()).bottom);
		expect(rect(swatch()).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(hex.element()).right).toBeCloseTo(rect(root()).right, 0);
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { area, hue, areaBox, hueTrack, hex, swatch, root } = await setup();

		expect(centerOf(area.element()).x).toBeCloseTo(pointIn(areaBox(), 25, 80).x, 0);
		expect(centerOf(hue.element()).x).toBeCloseTo(pointAlong(hueTrack(), 1 - 220 / 360).x, 0);
		expect(rect(swatch()).right).toBeCloseTo(rect(root()).right, 0);
		expect(rect(hex.element()).left).toBeCloseTo(rect(root()).left, 0);
		expect(getComputedStyle(areaBox()).backgroundImage).toBe(areaShading('270deg'));
		expect(getComputedStyle(hueTrack()).backgroundImage).toBe(hueSweep('270deg'));
	});

	it('paints the area in the hue, and the swatch and area thumb in the value', async () => {
		const { area, hue, areaBox, hueTrack, swatch } = await setup();

		expect(getComputedStyle(areaBox()).backgroundImage).toBe(areaShading('90deg'));
		expect(getComputedStyle(hueTrack()).backgroundImage).toBe(hueSweep('90deg'));
		expect(getComputedStyle(areaBox()).backgroundColor).toBe(resolvedColor(oklchOf(pureHue(220))));
		expect(getComputedStyle(swatch()).backgroundColor).toBe(resolvedColor(oklchOf(blue)));
		expect(getComputedStyle(area.element()).backgroundColor).toBe(resolvedColor(oklchOf(blue)));
		expect(getComputedStyle(hue.element()).backgroundColor).toBe(
			resolvedColor(oklchOf(pureHue(220)))
		);
	});

	it('writes colors in oklch as the browser converts them', () => {
		for (const hex of [blue, '#0d9488', '#fedcba', '#ff0000']) {
			const [lightness, chroma, angle] = resolvedOklch(hex);
			const [ours, ourChroma, ourAngle] = parseOklch(oklchOf(hex));
			expect(ours).toBeCloseTo(lightness, 3);
			expect(ourChroma).toBeCloseTo(chroma, 3);
			expect(ourAngle).toBeCloseTo(angle, 1);
		}
	});

	it('keeps its colors in forced colors mode', async () => {
		// Resolved first: forced colors would also replace the probe's color.
		const pure = resolvedColor(oklchOf(pureHue(220)));
		const value = resolvedColor(oklchOf(blue));
		await forceColors();
		const { areaBox, hueTrack, swatch } = await setup();

		expect(getComputedStyle(areaBox()).backgroundColor).toBe(pure);
		expect(getComputedStyle(swatch()).backgroundColor).toBe(value);
		expect(getComputedStyle(areaBox()).backgroundImage).toContain('gradient');
		expect(getComputedStyle(hueTrack()).backgroundImage).toContain('gradient');
	});

	it.each([
		['', false],
		[' in forced colors mode', true]
	])('rings each thumb in light and dark%s, so it shows on any color', async (_, forced) => {
		const light = resolvedColor('oklch(100% 0 none)');
		const dark = resolvedColor('oklch(0% 0 none / 0.6)');
		if (forced) await forceColors();
		const { area, hue } = await setup();

		for (const thumb of [area, hue]) {
			const style = getComputedStyle(thumb.element());
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopColor).toBe(light);
			expect(style.boxShadow).toContain(dark);
		}
	});

	it('keeps the accent focus ring on a thumb in forced colors mode', async () => {
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		await forceColors();
		const { area } = await setup();

		await focusByTab(area);

		expect(getComputedStyle(area.element()).outlineStyle).toBe('solid');
		expect(getComputedStyle(area.element()).outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('shows a focus ring in the accent color on each control when focused from the keyboard', async () => {
		const { area, hue, hex } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await focusByTab(area);
		expect(getComputedStyle(area.element()).outlineStyle).toBe('solid');
		expect(getComputedStyle(area.element()).outlineColor).toBe('oklch(0.5 0.2 140)');

		await userEvent.tab();
		expect(getComputedStyle(hue.element()).outlineStyle).toBe('solid');
		expect(getComputedStyle(hue.element()).outlineColor).toBe('oklch(0.5 0.2 140)');

		await userEvent.tab();
		expect(getComputedStyle(hex.element()).outlineStyle).toBe('solid');
		expect(getComputedStyle(hex.element()).outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { area, hue, hex } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			for (const slider of [area, hue]) {
				await expect.element(slider).toHaveAttribute('aria-disabled', 'true');
				await expect.element(slider).not.toHaveAttribute('tabindex');
			}
			await expect.element(hex).toBeDisabled();
		});

		it('ignores the pointer', async () => {
			const { area, hue, areaBox, hueTrack, onchange } = await setup({ disabled: true });

			await commands.dragPointer([pointIn(areaBox(), 10, 10)]);
			await commands.dragPointer([pointAlong(hueTrack(), 0.1)]);

			await expectArea(area, 75, 80);
			await expect.element(hue).toHaveAttribute('aria-valuenow', '220');
			await expect.element(area).not.toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('ignores keys while focused', async () => {
			const { area, hue, rerender, onchange } = await setup();
			await focusByTab(area);

			await rerender({ disabled: true });
			// Firefox keeps focus on a thumb that stops being focusable, so keys still reach it there;
			// Chromium blurs it. Dispatching on each thumb reaches its handler in every engine.
			for (const slider of [area, hue]) {
				for (const key of ['ArrowRight', 'End']) {
					slider.element().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
				}
			}

			await expectArea(area, 75, 80);
			await expect.element(hue).toHaveAttribute('aria-valuenow', '220');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('fades out once, the hex field with the rest', async () => {
			const { group, area, hue, hex } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(group.element()).opacity).toBe('0.3');
			for (const part of [area, hue, hex])
				expect(group.element().contains(part.element())).toBe(true);
			expect(getComputedStyle(hex.element()).opacity).toBe('1');
			expect(getComputedStyle(hex.element()).cursor).toBe('not-allowed');
		});
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(ColorPicker, {
			target: wrapper,
			props: {
				...texts
			}
		});

		expect(fontOf(page.getByText('Accent').element())).toEqual(fontOf(wrapper));
		expect(fontOf(controls().hex.element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { area, hex } = await setup();
		expect(rect(area.element()).width).toBe(16);
		expect(getComputedStyle(hex.element()).borderTopLeftRadius).toBe('6px');

		overrideToken('--ui-space-4', '24px');
		overrideToken('--ui-radius-md', '10px');

		expect(rect(area.element()).width).toBe(24);
		expect(getComputedStyle(hex.element()).borderTopLeftRadius).toBe('10px');
	});

	it('takes the area’s height from --color-picker-area-block-size, 10rem by default', async () => {
		const { areaBox, rerender } = await setup();
		expect(rect(areaBox()).height).toBe(160);

		await rerender({ style: 'width: 320px; --color-picker-area-block-size: 6rem' });

		expect(rect(areaBox()).height).toBe(96);
	});

	it('is at least 16rem wide by default', async () => {
		const { root } = await setup({ style: 'width: 10rem' });

		expect(rect(root()).width).toBe(256);
	});
});

describe('ColorPicker attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { group, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('color-picker', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(group).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the group only', async () => {
		const { group, area, root } = await setup({
			name: 'accent',
			'data-testid': 'accent',
			title: 'Brand accent'
		});

		await expect.element(group).toHaveAttribute('data-testid', 'accent');
		await expect.element(group).toHaveAttribute('title', 'Brand accent');
		expect(root()).not.toHaveAttribute('data-testid');
		await expect.element(area).not.toHaveAttribute('data-testid');
		expect(root().querySelector('input[type="hidden"]')).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the group', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(ColorPicker, {
			...texts,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('group').element());
	});

	it('keeps the role it owns', async () => {
		// @ts-expect-error `role` is owned.
		const owned: Partial<ColorPickerProps> = { role: 'region' };
		const { group } = await setup(owned);

		await expect.element(group).toHaveAttribute('role', 'group');
	});

	it('uses a consumer id for the group, keeping the label linked', async () => {
		const { group } = await setup({ id: 'accent' });

		await expect.element(group).toHaveAttribute('id', 'accent');
		await expect.element(group).toHaveAccessibleName('Accent');
	});

	it('passes through handlers, which see the events its controls let bubble', async () => {
		const onfocusin = vi.fn();
		const onkeydown = vi.fn();
		const { area } = await setup({ onfocusin, onkeydown });

		await focusByTab(area);
		await userEvent.keyboard('{ArrowUp}');

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'ArrowUp' }));
	});
});

describe('ColorPicker in a form', () => {
	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Used for links.', error: 'Too light.' },
			'Used for links. Too light.',
			true
		],
		['description only', { description: 'Used for links.' }, 'Used for links.', false],
		['error only', { error: 'Too light.' }, 'Too light.', true]
	])('links the %s to every control', async (_, props, description, invalid) => {
		const { area, hue, hex } = await setupInForm(props);

		for (const control of [area, hue, hex]) {
			await expectFieldMessages(control, props, description, invalid);
		}
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="brand">Matches the logo.</p>');
		const { area, hue, hex } = await setupInForm({
			description: 'Used for links.',
			error: 'Too light.',
			'aria-describedby': 'brand'
		});

		for (const control of [area, hue, hex]) {
			await expect
				.element(control)
				.toHaveAccessibleDescription('Used for links. Too light. Matches the logo.');
		}
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { area, hue, hex } = await setupInForm();

		for (const control of [area, hue, hex]) {
			await expect.element(control).not.toHaveAttribute('aria-describedby');
			await expect.element(control).not.toHaveAttribute('aria-invalid');
		}
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, controls and error in that order', async () => {
		const { area, hex } = await setupInForm({
			description: 'Used for links.',
			error: 'Too light.'
		});

		expectInDocumentOrder(
			page.getByText('Accent', { exact: true }),
			page.getByText('Used for links.'),
			area,
			hex,
			page.getByText('Too light.')
		);
	});

	it('borders the hex field with --ui-color-danger given an error', async () => {
		const { hex } = await setupInForm({ error: 'Too light.' });
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(hex.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its value under its name, as six lowercase digits', async () => {
		const { entries } = await setupInForm({ value: '#36C' });

		expect(entries()).toEqual([['accent', blue]]);
	});

	it('submits the newly chosen value', async () => {
		const { area, entries } = await setupInForm();
		await focusByTab(area);

		await userEvent.keyboard('{End}');

		expect(entries()).toEqual([['accent', hsv(220, 100, 80)]]);
	});

	it('submits black without a value', async () => {
		const { entries } = await setupInForm({ value: undefined });

		expect(entries()).toEqual([['accent', '#000000']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ disabled: true });

		expect(entries()).toEqual([]);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Too light.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { area, hex, onchange, entries } = await setupInForm();
		await focusByTab(area);
		await userEvent.keyboard('{Home}');
		onchange.mockClear();

		await clickReset();

		await expect.element(hex).toHaveValue(blue);
		await expectArea(area, 75, 80);
		await expect.poll(entries).toEqual([['accent', blue]]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(blue);
	});

	it('shows the value in the hex field after a reset with nothing changed', async () => {
		const { hex, onchange, entries } = await setupInForm({ value: '#36C' });

		await clickReset();
		await afterReset();

		await expect.element(hex).toHaveValue(blue);
		expect(entries()).toEqual([['accent', blue]]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, area, hex, onchange, unmount } = await setupInForm();
		await focusByTab(area);
		await userEvent.keyboard('{Home}');
		onchange.mockClear();
		const field = hex.element();
		await unmount();
		form.append(field);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, area, onchange } = await setupInForm();
		await focusByTab(area);
		await userEvent.keyboard('{Home}');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expectArea(area, 0, 80);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm();
		form.id = 'theme';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(ColorPicker, {
			target: outside,
			props: {
				...texts,
				label: 'Background',
				areaLabel: 'Background saturation and brightness',
				hueLabel: 'Background hue',
				hexLabel: 'Background hex',
				name: 'background',
				form: 'theme',
				value: '#fedcba',
				onchange
			}
		});
		expect(entries()).toEqual([
			['accent', blue],
			['background', '#fedcba']
		]);
		const hex = page.getByRole('textbox', { name: 'Background hex' });
		await hex.fill('#123456');
		await userEvent.tab();
		onchange.mockClear();

		await clickReset();

		await expect.element(hex).toHaveValue('#fedcba');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('#fedcba');
	});
});
