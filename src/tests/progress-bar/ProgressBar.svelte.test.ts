import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { ProgressBar, type ProgressBarProps } from '#lib';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { innerRect, rect } from '../fixtures/rect.js';
import { reduceMotion } from '../fixtures/reduced-motion.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(
	props: Partial<ComponentProps<typeof ProgressBar>> = {},
	target?: HTMLElement
) {
	const result = await render(ProgressBar, {
		target,
		props: { value: 40, label: 'Uploading', ...props }
	});
	const bar = page.getByRole('progressbar');
	const fill = () => bar.element().querySelector<HTMLElement>('.fill')!;
	const track = () => fill().parentElement!;
	return { ...result, bar, fill, track };
}

/**
 * Holds the indeterminate sweep at `share` of its run, so a test can measure where it is. It
 * repeats, so a `share` of 1 is the start of the next run.
 */
function holdSweep(fill: HTMLElement, share: number) {
	const [sweep] = fill.getAnimations();
	sweep.pause();
	sweep.currentTime = Number(sweep.effect!.getComputedTiming().duration) * share;
}

describe('ProgressBar', () => {
	it('is a progress bar named by its label, with its value in the default range', async () => {
		const { bar } = await setup();

		await expect.element(bar).toHaveAccessibleName('Uploading');
		await expect.element(bar).toHaveAttribute('aria-valuenow', '40');
		await expect.element(bar).toHaveAttribute('aria-valuemin', '0');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '100');
		await expect.element(bar).not.toHaveAttribute('aria-valuetext');
		await expect.element(page.getByText('Uploading')).toBeVisible();
	});

	it('is indeterminate without a value, announcing no number', async () => {
		const { bar } = await setup({ value: undefined });

		await expect.element(bar).not.toHaveAttribute('aria-valuenow');
		await expect.element(bar).toHaveAttribute('aria-valuemin', '0');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '100');
	});

	it.each([NaN, Infinity, -Infinity])(
		'is indeterminate for a value of %d, as a native progress element is',
		async (value) => {
			await reduceMotion();
			const { bar, fill, track } = await setup({ value });

			await expect.element(bar).not.toHaveAttribute('aria-valuenow');
			expect(rect(fill()).left).toBeCloseTo(
				innerRect(track()).left + innerRect(track()).width * 0.3,
				0
			);
		}
	);

	it('takes a custom range', async () => {
		const { bar } = await setup({ value: 15, min: 10, max: 30 });

		await expect.element(bar).toHaveAttribute('aria-valuenow', '15');
		await expect.element(bar).toHaveAttribute('aria-valuemin', '10');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '30');
	});

	it.each([
		[-5, '0'],
		[120, '100']
	])('clamps a value of %d to %s', async (value, clamped) => {
		const { bar } = await setup({ value });

		await expect.element(bar).toHaveAttribute('aria-valuenow', clamped);
	});

	it('shows the value text and announces it in place of the number', async () => {
		const { bar } = await setup({ value: 3, max: 8, valueText: '3 of 8 files' });

		await expect.element(bar).toHaveAttribute('aria-valuetext', '3 of 8 files');
		await expect.element(page.getByText('3 of 8 files')).toBeVisible();
	});

	it('shows and announces value text while indeterminate', async () => {
		const { bar } = await setup({ value: undefined, valueText: 'Preparing…' });

		await expect.element(bar).toHaveAttribute('aria-valuetext', 'Preparing…');
		await expect.element(page.getByText('Preparing…')).toBeVisible();
	});

	it('renders no label without one, taking its name from aria-label', async () => {
		const { bar } = await setup({ label: undefined, 'aria-label': 'Upload' });

		await expect.element(bar).toHaveAccessibleName('Upload');
		await expect.element(bar).not.toHaveAttribute('aria-labelledby');
		await expect.element(page.getByText('Uploading')).not.toBeInTheDocument();
	});

	it('takes its name from a consumer aria-labelledby after its own label', async () => {
		addToBody('<p id="file">holiday.jpg</p>');
		const { bar } = await setup({ 'aria-labelledby': 'file' });

		await expect.element(bar).toHaveAccessibleName('Uploading holiday.jpg');
	});

	it('takes its description from aria-describedby', async () => {
		addToBody('<p id="hint">Keep this tab open until it finishes.</p>');
		const { bar } = await setup({ 'aria-describedby': 'hint' });

		await expect.element(bar).toHaveAccessibleDescription('Keep this tab open until it finishes.');
	});

	it('uses a consumer id, keeping its label linked', async () => {
		const { bar } = await setup({ id: 'upload' });

		await expect.element(bar).toHaveAttribute('id', 'upload');
		await expect.element(bar).toHaveAttribute('aria-labelledby', 'upload-label');
		await expect.element(bar).toHaveAccessibleName('Uploading');
	});

	it('is passed over by Tab', async () => {
		await setup({}, betweenButtons());

		await userEvent.click(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('fills the bar in proportion to the value', async () => {
		const { fill, track } = await setup({ value: 15, min: 10, max: 30, style: 'width: 402px' });

		const inner = innerRect(track());
		expect(rect(fill()).width).toBeCloseTo(inner.width / 4, 0);
		expect(rect(fill()).left).toBeCloseTo(inner.left, 0);
	});

	it.each([
		[0, 0],
		[100, 1]
	])('announces and fills %d% of the bar at the ends of the range', async (value, share) => {
		const { bar, fill, track } = await setup({ value });

		await expect.element(bar).toHaveAttribute('aria-valuenow', String(value));
		expect(rect(fill()).width).toBeCloseTo(innerRect(track()).width * share, 0);
	});

	it('follows a new value from the parent', async () => {
		const { bar, fill, track, rerender } = await setup();

		await rerender({ value: 70 });

		await expect.element(bar).toHaveAttribute('aria-valuenow', '70');
		expect(rect(fill()).width).toBeCloseTo(innerRect(track()).width * 0.7, 0);
	});

	it('turns determinate once a value arrives, and back without one', async () => {
		await reduceMotion();
		const { bar, fill, track, rerender } = await setup({ value: undefined });

		await rerender({ value: 25 });

		await expect.element(bar).toHaveAttribute('aria-valuenow', '25');
		expect(rect(fill()).left).toBeCloseTo(innerRect(track()).left, 0);
		expect(rect(fill()).width).toBeCloseTo(innerRect(track()).width * 0.25, 0);

		await rerender({ value: undefined });

		await expect.element(bar).not.toHaveAttribute('aria-valuenow');
		expect(rect(fill()).width).toBeCloseTo(innerRect(track()).width * 0.4, 0);
	});

	it('sweeps a segment across the track while indeterminate', async () => {
		const { fill, track } = await setup({ value: undefined, style: 'width: 402px' });
		const inner = innerRect(track());

		holdSweep(fill(), 0);
		expect(rect(fill()).right).toBeCloseTo(inner.left, 0);

		holdSweep(fill(), 0.5);
		expect(rect(fill()).left).toBeCloseTo(inner.left + inner.width * 0.3, 0);
		expect(rect(fill()).width).toBeCloseTo(inner.width * 0.4, 0);

		holdSweep(fill(), 0.999);
		expect(rect(fill()).left).toBeCloseTo(inner.right, 0);
	});

	it('keeps sweeping while indeterminate', async () => {
		const { fill } = await setup({ value: undefined });
		const [sweep] = fill().getAnimations();

		expect(sweep.playState).toBe('running');
		expect(sweep.effect!.getComputedTiming().iterations).toBe(Infinity);
	});

	it('holds the segment still in the middle of the track for reduced motion', async () => {
		await reduceMotion();
		const { fill, track } = await setup({ value: undefined, style: 'width: 402px' });
		const inner = innerRect(track());

		expect(fill().getAnimations()).toEqual([]);
		expect(rect(fill()).left).toBeCloseTo(inner.left + inner.width * 0.3, 0);
		expect(rect(fill()).width).toBeCloseTo(inner.width * 0.4, 0);
	});

	it('does not animate a determinate bar', async () => {
		const { fill } = await setup();

		expect(fill().getAnimations()).toEqual([]);
	});

	it('puts the label at the start, the value text at the end and the bar below', async () => {
		const result = await setup({ valueText: '40%', style: 'width: 300px' });
		const bar = rect(result.bar.element());
		const label = rect(page.getByText('Uploading').element());
		const value = rect(page.getByText('40%').element());
		const track = rect(result.track());

		expect(label.left).toBeCloseTo(bar.left, 1);
		expect(value.right).toBeCloseTo(bar.right, 1);
		expect(track.top).toBeGreaterThanOrEqual(label.bottom);
		expect(track.width).toBeCloseTo(bar.width, 1);
	});

	it('puts the value text at the end without a label', async () => {
		const { bar } = await setup({ label: undefined, 'aria-label': 'Upload', valueText: '40%' });

		expect(rect(page.getByText('40%').element()).right).toBeCloseTo(rect(bar.element()).right, 1);
	});

	it('clips a full bar to the track’s rounded corners', async () => {
		const { fill, track } = await setup({ value: 100 });

		expect(rect(fill()).width).toBe(innerRect(track()).width);
		// WebKit hit-tests a child outside its parent's rounded clip, so elementFromPoint can't show it.
		expect(getComputedStyle(track()).overflow).toBe('hidden');
	});

	it('fills the track’s height, which follows the spacing token', async () => {
		overrideToken('--ui-space-2', '12px');
		const { fill, track } = await setup();

		expect(track().clientHeight).toBe(12);
		expect(rect(fill()).height).toBe(12);
	});

	it('mirrors its layout and fills from the right in right-to-left text', async () => {
		rightToLeftPage();
		const result = await setup({ valueText: '40%', style: 'width: 300px' });
		const { fill, track } = result;
		const bar = rect(result.bar.element());
		const label = rect(page.getByText('Uploading').element());
		const value = rect(page.getByText('40%').element());

		expect(label.right).toBeCloseTo(bar.right, 1);
		expect(value.left).toBeCloseTo(bar.left, 1);
		expect(rect(fill()).right).toBeCloseTo(innerRect(track()).right, 0);
		expect(rect(fill()).width).toBeCloseTo(innerRect(track()).width * 0.4, 0);
	});

	it('sweeps from right to left in right-to-left text', async () => {
		rightToLeftPage();
		const { fill, track } = await setup({ value: undefined, style: 'width: 402px' });
		const inner = innerRect(track());

		holdSweep(fill(), 0);
		expect(rect(fill()).left).toBeCloseTo(inner.right, 0);

		holdSweep(fill(), 0.999);
		expect(rect(fill()).right).toBeCloseTo(inner.left, 0);
	});

	it('draws the bar in the accent color inside a bordered track', async () => {
		const { fill, track } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');

		expect(getComputedStyle(fill()).backgroundColor).toBe('oklch(0.5 0.2 140)');
		const trackStyle = getComputedStyle(track());
		expect(trackStyle.borderTopStyle).toBe('solid');
		expect(trackStyle.borderTopColor).toBe('oklch(0.6 0.1 30)');
	});

	it('mutes the value text and paints the track in the background color', async () => {
		const { track } = await setup({ valueText: '40%' });
		overrideToken('--ui-color-fg-muted', 'oklch(45% 0.05 250)');
		overrideToken('--ui-color-bg', 'oklch(95% 0.02 90)');

		expect(getComputedStyle(page.getByText('40%').element()).color).toBe('oklch(0.45 0.05 250)');
		expect(getComputedStyle(track()).backgroundColor).toBe('oklch(0.95 0.02 90)');
	});

	it('draws the indeterminate segment in the accent color', async () => {
		const { fill } = await setup({ value: undefined });
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		expect(getComputedStyle(fill()).backgroundColor).toBe('oklch(0.5 0.2 140)');
	});

	it.each([
		['a determinate bar', 40],
		['an indeterminate segment', undefined]
	])('draws %s in the system highlight color in forced colors mode', async (_, value) => {
		await forceColors();
		const { fill } = await setup({ value });

		expect(getComputedStyle(fill()).backgroundColor).toBe(systemColors('Highlight')[0]);
	});

	it('keeps the track’s border in forced colors, where its background goes', async () => {
		await forceColors();
		const { track } = await setup({ value: undefined });

		const style = getComputedStyle(track());
		expect(style.borderTopStyle).toBe('solid');
		expect(parseFloat(style.borderTopWidth)).toBeGreaterThan(0);
	});

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit')(
		'draws the track’s border in the forced text color',
		async () => {
			await forceColors();
			const { track } = await setup();

			expect(getComputedStyle(track()).borderTopColor).toBe(systemColors('CanvasText')[0]);
		}
	);

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(ProgressBar, { target: wrapper, props: { value: 40, label: 'Uploading' } });

		expect(fontOf(page.getByText('Uploading').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { track } = await setup();
		const radius = () => getComputedStyle(track()).borderTopLeftRadius;
		expect(radius()).toBe('4px');

		overrideToken('--ui-radius-sm', '8px');

		expect(radius()).toBe('8px');
	});
});

describe('ProgressBar attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { bar } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		await expect.element(bar).toHaveClass('progress-bar', 'wide');
		await expect.element(bar).not.toHaveClass('hidden');
		expect(getComputedStyle(bar.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.inline { display: inline-grid }</style>');
		const { bar } = await setup({ class: 'inline' });

		expect(getComputedStyle(bar.element()).display).toBe('inline-grid');
	});

	it('passes other attributes to the progress bar', async () => {
		const { bar } = await setup({ 'data-testid': 'upload', title: 'Upload progress' });

		await expect.element(bar).toHaveAttribute('data-testid', 'upload');
		await expect.element(bar).toHaveAttribute('title', 'Upload progress');
	});

	it('binds ref to the progress bar', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(ProgressBar, {
			value: 40,
			label: 'Uploading',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('progressbar').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<ProgressBarProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'meter' },
			// @ts-expect-error `aria-valuenow` is owned.
			{ 'aria-valuenow': 90 },
			// @ts-expect-error `aria-valuemin` is owned.
			{ 'aria-valuemin': 50 },
			// @ts-expect-error `aria-valuemax` is owned.
			{ 'aria-valuemax': 95 },
			// @ts-expect-error `aria-valuetext` is owned.
			{ 'aria-valuetext': 'done' }
		];
		const { bar } = await setup(Object.assign({}, ...owned) as Partial<ProgressBarProps>);

		await expect.element(bar).toHaveAttribute('aria-valuenow', '40');
		await expect.element(bar).toHaveAttribute('aria-valuemin', '0');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '100');
		await expect.element(bar).not.toHaveAttribute('aria-valuetext');
	});

	it('keeps aria-valuenow off an indeterminate bar', async () => {
		// @ts-expect-error `aria-valuenow` is owned.
		const { bar } = await setup({ value: undefined, 'aria-valuenow': 90 });

		await expect.element(bar).not.toHaveAttribute('aria-valuenow');
	});
});
