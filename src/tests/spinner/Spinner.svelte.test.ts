import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Spinner, type SpinnerProps } from '#lib';
import { overrideAccent } from '../fixtures/accent.js';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { holdAnimation } from '../fixtures/animation.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { centerOf } from '../fixtures/on-top.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { rect } from '../fixtures/rect.js';
import { reduceMotion } from '../fixtures/reduced-motion.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Spinner>> = {}, target?: HTMLElement) {
	const result = await render(Spinner, { target, props: { label: 'Loading', ...props } });
	const spinner = page.getByRole('progressbar');
	const ring = () => spinner.element().querySelector('svg')!;
	const arc = () => ring().querySelector<SVGCircleElement>('.arc')!;
	const track = () => ring().querySelector<SVGCircleElement>('.track')!;
	return { ...result, spinner, ring, arc, track };
}

/** What a user hits on the ring `degrees` clockwise from its top, along the circles' stroke. */
function onRing(ring: SVGSVGElement, degrees: number) {
	const centre = centerOf(ring);
	// The circles' radius, 6.5 of the 16 units across the view box.
	const radius = (rect(ring).width * 6.5) / 16;
	const angle = (degrees * Math.PI) / 180;
	return document.elementFromPoint(
		centre.x + radius * Math.sin(angle),
		centre.y - radius * Math.cos(angle)
	);
}

describe('Spinner', () => {
	it('is an indeterminate progress bar named by its label', async () => {
		const { spinner } = await setup();

		await expect.element(spinner).toHaveAccessibleName('Loading');
		await expect.element(spinner).not.toHaveAttribute('aria-valuenow');
		await expect.element(spinner).not.toHaveAttribute('aria-valuetext');
		await expect.element(page.getByText('Loading')).toBeVisible();
	});

	it('hides its ring from assistive technology', async () => {
		const { ring } = await setup();

		expect(ring().getAttribute('aria-hidden')).toBe('true');
	});

	it('renders no label without one, taking its name from aria-label', async () => {
		const { spinner } = await setup({ label: undefined, 'aria-label': 'Loading messages' });

		await expect.element(spinner).toHaveAccessibleName('Loading messages');
		await expect.element(spinner).not.toHaveAttribute('aria-labelledby');
		await expect.element(page.getByText('Loading', { exact: true })).not.toBeInTheDocument();
	});

	it('takes its name from a consumer aria-labelledby after its own label', async () => {
		addToBody('<p id="inbox">Inbox</p>');
		const { spinner } = await setup({ 'aria-labelledby': 'inbox' });

		await expect.element(spinner).toHaveAccessibleName('Loading Inbox');
	});

	it('takes its description from aria-describedby', async () => {
		addToBody('<p id="hint">This can take a minute.</p>');
		const { spinner } = await setup({ 'aria-describedby': 'hint' });

		await expect.element(spinner).toHaveAccessibleDescription('This can take a minute.');
	});

	it('uses a consumer id, keeping its label linked', async () => {
		const { spinner } = await setup({ id: 'saving', label: 'Saving' });

		await expect.element(spinner).toHaveAttribute('id', 'saving');
		await expect.element(spinner).toHaveAttribute('aria-labelledby', 'saving-label');
		await expect.element(spinner).toHaveAccessibleName('Saving');
	});

	it('follows a label the parent adds and takes away', async () => {
		const { spinner, rerender } = await setup({ label: undefined, 'aria-label': 'Loading' });

		await rerender({ label: 'Saving' });

		await expect.element(spinner).toHaveAccessibleName('Saving');
		await expect.element(page.getByText('Saving')).toBeVisible();

		await rerender({ label: undefined });

		await expect.element(spinner).toHaveAccessibleName('Loading');
		await expect.element(spinner).not.toHaveAttribute('aria-labelledby');
		await expect.element(page.getByText('Saving')).not.toBeInTheDocument();
	});

	it('is passed over by Tab', async () => {
		await setup({}, betweenButtons());

		await userEvent.click(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('turns the ring clockwise, a full turn each run, without end', async () => {
		const { ring } = await setup();
		const [spin] = ring().getAnimations();

		expect(spin.playState).toBe('running');
		expect(spin.effect!.getComputedTiming().iterations).toBe(Infinity);

		holdAnimation(ring(), 0.25);
		expect(getComputedStyle(ring()).rotate).toBe('90deg');

		holdAnimation(ring(), 0.5);
		expect(getComputedStyle(ring()).rotate).toBe('180deg');
	});

	it('starts the arc at the top and turns clockwise in right-to-left text too', async () => {
		rightToLeftPage();
		overrideToken('--ui-icon-size', '64px');
		const { ring, arc, track } = await setup();

		holdAnimation(ring(), 0);
		expect(onRing(ring(), 45)).toBe(arc());
		expect(onRing(ring(), -45)).toBe(track());

		holdAnimation(ring(), 0.25);
		expect(onRing(ring(), 135)).toBe(arc());
		expect(onRing(ring(), 45)).toBe(track());
	});

	it('holds the ring still for reduced motion', async () => {
		await reduceMotion();
		const { ring } = await setup();

		expect(ring().getAnimations()).toEqual([]);
		expect(getComputedStyle(ring()).rotate).toBe('none');
	});

	it('draws a quarter of the ring from the top over a full track', async () => {
		await reduceMotion();
		overrideToken('--ui-icon-size', '64px');
		const { ring, arc, track } = await setup();
		const centre = centerOf(ring());

		expect(rect(arc()).toJSON()).toEqual(rect(track()).toJSON());
		expect(onRing(ring(), 45)).toBe(arc());
		expect(onRing(ring(), -45)).toBe(track());
		expect(onRing(ring(), 135)).toBe(track());
		expect(onRing(ring(), 225)).toBe(track());
		expect(document.elementFromPoint(centre.x, centre.y)).not.toBe(arc());
		expect(document.elementFromPoint(centre.x, centre.y)).not.toBe(track());
	});

	it('sizes the ring by the icon size token', async () => {
		overrideToken('--ui-icon-size', '40px');
		const { ring } = await setup();

		expect(rect(ring()).width).toBe(40);
		expect(rect(ring()).height).toBe(40);
	});

	it('keeps the ring full size beside a long, wrapping label', async () => {
		const { ring } = await setup({
			label: 'Fetching your messages, contacts and calendar from the server',
			style: 'max-inline-size: 10rem'
		});

		expect(rect(page.getByText(/^Fetching/).element()).height).toBeGreaterThan(
			rect(ring()).height * 2
		);
		expect(rect(ring()).width).toBe(16);
		expect(rect(ring()).height).toBe(16);
	});

	it('puts the ring at the start with the label after it, centred on each other', async () => {
		const { ring } = await setup();
		const label = rect(page.getByText('Loading').element());
		const box = rect(ring());

		expect(label.left).toBeGreaterThan(box.right);
		expect((label.top + label.bottom) / 2).toBeCloseTo((box.top + box.bottom) / 2, 0);
	});

	it('spaces the label from the ring by the spacing token', async () => {
		overrideToken('--ui-space-2', '13px');
		const { ring } = await setup();

		expect(rect(page.getByText('Loading').element()).left - rect(ring()).right).toBeCloseTo(13, 0);
	});

	it('puts the ring at the right, before the label, in right-to-left text', async () => {
		rightToLeftPage();
		const { ring } = await setup();

		expect(rect(page.getByText('Loading').element()).right).toBeLessThan(rect(ring()).left);
	});

	it('sits inline with the text around it', async () => {
		const paragraph = addToBody('<p><span>Fetching</span> <span></span> <span>now</span></p>');
		const [before, target, after] = paragraph.querySelectorAll('span');
		const { spinner } = await setup({}, target);
		const box = rect(spinner.element());

		expect(rect(before).right).toBeLessThanOrEqual(box.left);
		expect(rect(after).left).toBeGreaterThanOrEqual(box.right);
		for (const word of [before, after]) {
			expect(rect(word).top).toBeLessThan(box.bottom);
			expect(rect(word).bottom).toBeGreaterThan(box.top);
		}
	});

	it('draws the arc in the accent color over a faint accent track', async () => {
		const { arc, track } = await setup();
		overrideAccent();

		expect(getComputedStyle(arc()).stroke).toBe('oklch(0.5 0.2 140)');
		expect(getComputedStyle(track()).stroke).toBe('oklch(0.5 0.2 140 / 0.2)');
	});

	it('draws the arc in the system highlight color, without the track, in forced colors mode', async () => {
		await forceColors();
		const { arc, track } = await setup();

		expect(getComputedStyle(arc()).stroke).toBe(systemColors('Highlight')[0]);
		expect(getComputedStyle(track()).visibility).toBe('hidden');
		expect(getComputedStyle(arc()).visibility).toBe('visible');
	});

	it('shows the label in the text color', async () => {
		await setup();
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 20)');

		expect(getComputedStyle(page.getByText('Loading').element()).color).toBe('oklch(0.3 0.1 20)');
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Spinner, { target: wrapper, props: { label: 'Loading' } });

		expect(fontOf(page.getByText('Loading').element())).toEqual(fontOf(wrapper));
	});
});

describe('Spinner attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { spinner } = await setup({ class: ['busy', { hidden: false }], style: 'margin: 7px' });

		await expect.element(spinner).toHaveClass('spinner', 'busy');
		await expect.element(spinner).not.toHaveClass('hidden');
		expect(getComputedStyle(spinner.element()).marginTop).toBe('7px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block; color: oklch(40% 0.1 30) }</style>');
		const { spinner } = await setup({ class: 'block' });

		expect(getComputedStyle(spinner.element()).display).toBe('block');
		expect(getComputedStyle(spinner.element()).color).toBe('oklch(0.4 0.1 30)');
	});

	it('passes other attributes to the spinner', async () => {
		const { spinner } = await setup({ 'data-testid': 'inbox', title: 'Loading the inbox' });

		await expect.element(spinner).toHaveAttribute('data-testid', 'inbox');
		await expect.element(spinner).toHaveAttribute('title', 'Loading the inbox');
	});

	it('binds ref to the spinner', async () => {
		let ref: HTMLSpanElement | null | undefined;
		await render(Spinner, {
			label: 'Loading',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('progressbar').element());
	});

	it('keeps the attributes it owns, staying indeterminate', async () => {
		const owned: Partial<SpinnerProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'status' },
			// @ts-expect-error `aria-valuenow` is owned.
			{ 'aria-valuenow': 90 },
			// @ts-expect-error `aria-valuemin` is owned.
			{ 'aria-valuemin': 50 },
			// @ts-expect-error `aria-valuemax` is owned.
			{ 'aria-valuemax': 95 },
			// @ts-expect-error `aria-valuetext` is owned.
			{ 'aria-valuetext': 'done' }
		];
		const { spinner } = await setup(Object.assign({}, ...owned) as Partial<SpinnerProps>);

		await expect.element(spinner).toHaveAttribute('role', 'progressbar');
		await expect.element(spinner).not.toHaveAttribute('aria-valuenow');
		await expect.element(spinner).not.toHaveAttribute('aria-valuemin');
		await expect.element(spinner).not.toHaveAttribute('aria-valuemax');
		await expect.element(spinner).not.toHaveAttribute('aria-valuetext');
	});
});
