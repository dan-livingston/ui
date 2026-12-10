import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Meter, type MeterProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { rect } from '../fixtures/rect.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Meter>> = {}) {
	const result = await render(Meter, { value: 40, label: 'Storage', ...props });
	const meter = page.getByRole('meter');
	const fill = () => meter.element().querySelector('.fill')!;
	const track = () => fill().parentElement!;
	return { ...result, meter, fill, track };
}

describe('Meter', () => {
	it('is a meter named by its label, with its value in the default range', async () => {
		const { meter } = await setup();

		await expect.element(meter).toHaveAccessibleName('Storage');
		await expect.element(meter).toHaveAttribute('aria-valuenow', '40');
		await expect.element(meter).toHaveAttribute('aria-valuemin', '0');
		await expect.element(meter).toHaveAttribute('aria-valuemax', '100');
		await expect.element(meter).not.toHaveAttribute('aria-valuetext');
		await expect.element(page.getByText('Storage')).toBeVisible();
	});

	it('takes a custom range', async () => {
		const { meter } = await setup({ value: 15, min: 10, max: 30 });

		await expect.element(meter).toHaveAttribute('aria-valuenow', '15');
		await expect.element(meter).toHaveAttribute('aria-valuemin', '10');
		await expect.element(meter).toHaveAttribute('aria-valuemax', '30');
	});

	it.each([
		[-5, '0'],
		[120, '100']
	])('clamps a value of %d to %s', async (value, clamped) => {
		const { meter } = await setup({ value });

		await expect.element(meter).toHaveAttribute('aria-valuenow', clamped);
	});

	it('shows the value text and announces it in place of the number', async () => {
		const { meter } = await setup({ valueText: '40 GB of 100 GB' });

		await expect.element(meter).toHaveAttribute('aria-valuetext', '40 GB of 100 GB');
		await expect.element(page.getByText('40 GB of 100 GB')).toBeVisible();
	});

	it('renders no label without one, taking its name from aria-label', async () => {
		const { meter } = await setup({ label: undefined, 'aria-label': 'Battery' });

		await expect.element(meter).toHaveAccessibleName('Battery');
		await expect.element(meter).not.toHaveAttribute('aria-labelledby');
		await expect.element(page.getByText('Storage')).not.toBeInTheDocument();
	});

	it('takes its name from a consumer aria-labelledby after its own label', async () => {
		addToBody('<p id="device">on this phone</p>');
		const { meter } = await setup({ 'aria-labelledby': 'device' });

		await expect.element(meter).toHaveAccessibleName('Storage on this phone');
	});

	it('takes its description from aria-describedby', async () => {
		addToBody('<p id="hint">Delete old photos to free space.</p>');
		const { meter } = await setup({ 'aria-describedby': 'hint' });

		await expect.element(meter).toHaveAccessibleDescription('Delete old photos to free space.');
	});

	it('uses a consumer id, keeping its label linked', async () => {
		const { meter } = await setup({ id: 'disk' });

		await expect.element(meter).toHaveAttribute('id', 'disk');
		await expect.element(meter).toHaveAttribute('aria-labelledby', 'disk-label');
		await expect.element(meter).toHaveAccessibleName('Storage');
	});

	it('is passed over by Tab', async () => {
		addToBody('<button type="button">Before</button>');
		await setup();
		addToBody('<button type="button">After</button>');

		await userEvent.click(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});
	it('fills the bar in proportion to the value', async () => {
		const { fill, track } = await setup({ value: 15, min: 10, max: 30, style: 'width: 402px' });

		const inner = track().clientWidth;
		expect(rect(fill()).width).toBeCloseTo(inner / 4, 0);
		expect(rect(fill()).left).toBeCloseTo(rect(track()).left + 1, 0);
	});

	it.each([
		[0, 0],
		[100, 1]
	])('fills %d% of the bar at the ends of the range', async (value, share) => {
		const { fill, track } = await setup({ value });

		expect(rect(fill()).width).toBeCloseTo(track().clientWidth * share, 0);
	});

	it('follows a new value from the parent', async () => {
		const { meter, fill, track, rerender } = await setup();

		await rerender({ value: 70 });

		await expect.element(meter).toHaveAttribute('aria-valuenow', '70');
		expect(rect(fill()).width).toBeCloseTo(track().clientWidth * 0.7, 0);
	});

	it('puts the label at the start, the value text at the end and the bar below', async () => {
		const result = await setup({ valueText: '40%', style: 'width: 300px' });
		const meter = rect(result.meter.element());
		const label = rect(page.getByText('Storage').element());
		const value = rect(page.getByText('40%').element());
		const track = rect(result.track());

		expect(label.left).toBeCloseTo(meter.left, 1);
		expect(value.right).toBeCloseTo(meter.right, 1);
		expect(track.top).toBeGreaterThanOrEqual(label.bottom);
		expect(track.width).toBeCloseTo(meter.width, 1);
	});

	it('puts the value text at the end without a label', async () => {
		const { meter } = await setup({ label: undefined, 'aria-label': 'Battery', valueText: '40%' });

		expect(rect(page.getByText('40%').element()).right).toBeCloseTo(rect(meter.element()).right, 1);
	});

	it('clips a full bar to the track’s rounded corners', async () => {
		const { fill, track } = await setup({ value: 100 });

		expect(rect(fill()).width).toBe(track().clientWidth);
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
		const meter = rect(result.meter.element());
		const label = rect(page.getByText('Storage').element());
		const value = rect(page.getByText('40%').element());

		expect(label.right).toBeCloseTo(meter.right, 1);
		expect(value.left).toBeCloseTo(meter.left, 1);
		expect(rect(fill()).right).toBeCloseTo(rect(track()).right - 1, 0);
		expect(rect(fill()).width).toBeCloseTo(track().clientWidth * 0.4, 0);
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

	it('draws the bar in the system highlight color in forced colors mode', async () => {
		await forceColors();
		const { fill } = await setup();

		expect(getComputedStyle(fill()).backgroundColor).toBe(systemColors('Highlight')[0]);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Meter, { target: wrapper, props: { value: 40, label: 'Storage' } });

		expect(fontOf(page.getByText('Storage').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { track } = await setup();
		const radius = () => getComputedStyle(track()).borderTopLeftRadius;
		expect(radius()).toBe('4px');

		overrideToken('--ui-radius-sm', '8px');

		expect(radius()).toBe('8px');
	});
});

describe('Meter attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { meter } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		await expect.element(meter).toHaveClass('meter', 'wide');
		await expect.element(meter).not.toHaveClass('hidden');
		expect(getComputedStyle(meter.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.inline { display: inline-grid }</style>');
		const { meter } = await setup({ class: 'inline' });

		expect(getComputedStyle(meter.element()).display).toBe('inline-grid');
	});

	it('passes other attributes to the meter', async () => {
		const { meter } = await setup({ 'data-testid': 'disk', title: 'Disk usage' });

		await expect.element(meter).toHaveAttribute('data-testid', 'disk');
		await expect.element(meter).toHaveAttribute('title', 'Disk usage');
	});

	it('binds ref to the meter', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Meter, {
			value: 40,
			label: 'Storage',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('meter').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<MeterProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'progressbar' },
			// @ts-expect-error `aria-valuenow` is owned.
			{ 'aria-valuenow': 90 },
			// @ts-expect-error `aria-valuemin` is owned.
			{ 'aria-valuemin': 50 },
			// @ts-expect-error `aria-valuemax` is owned.
			{ 'aria-valuemax': 95 },
			// @ts-expect-error `aria-valuetext` is owned.
			{ 'aria-valuetext': 'full' }
		];
		const { meter } = await setup(Object.assign({}, ...owned) as Partial<MeterProps>);

		await expect.element(meter).toHaveAttribute('aria-valuenow', '40');
		await expect.element(meter).toHaveAttribute('aria-valuemin', '0');
		await expect.element(meter).toHaveAttribute('aria-valuemax', '100');
		await expect.element(meter).not.toHaveAttribute('aria-valuetext');
	});
});
