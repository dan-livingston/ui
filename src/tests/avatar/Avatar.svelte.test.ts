import type { ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Avatar, type AvatarProps } from '#lib';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { brokenPicture, otherBrokenPicture, picture } from '../fixtures/images.js';
import { centerOf, isOnTop } from '../fixtures/on-top.js';
import { rect, textRect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Avatar>> = {}, target?: HTMLElement) {
	const result = await render(Avatar, { target, props: { name: 'Ada Lovelace', ...props } });
	const avatar = page.getByRole('img', { name: 'Ada Lovelace' });
	const initials = () => page.getByText('AL', { exact: true }).element();
	const image = () => avatar.element().querySelector('img');
	return { ...result, avatar, initials, image };
}

/** Waits until the avatar's `<img>` has loaded, or is gone after failing to. */
async function settled(image: () => HTMLImageElement | null) {
	await expect
		.poll(() => image() === null || (image()!.complete && image()!.naturalWidth > 0))
		.toBe(true);
}

describe('Avatar', () => {
	it('is an image named by the name, showing the initials', async () => {
		const { avatar, initials, image } = await setup();

		await expect.element(avatar).toBeVisible();
		await expect.element(avatar).not.toHaveAttribute('aria-hidden');
		expect(isOnTop(initials())).toBe(true);
		expect(image()).toBeNull();
	});

	it('shows the picture in place of the initials once it loads, keeping its name', async () => {
		const { avatar, image } = await setup({ src: picture() });
		await settled(image);

		expect(image()).toHaveAttribute('src', picture());
		expect(isOnTop(image()!)).toBe(true);
		await expect.element(page.getByText('AL', { exact: true })).not.toBeInTheDocument();
		await expect.element(avatar).toHaveAccessibleName('Ada Lovelace');
		expect(page.getByRole('img').all()).toHaveLength(1);
	});

	it('gives the picture no text, so a screen reader reads only the name', async () => {
		const { image } = await setup({ src: picture() });

		expect(image()).toHaveAttribute('alt', '');
	});

	it('falls back to the initials when the picture fails to load', async () => {
		const { avatar, initials, image } = await setup({ src: brokenPicture });

		await expect.poll(image).toBeNull();
		expect(isOnTop(initials())).toBe(true);
		await expect.element(avatar).toHaveAccessibleName('Ada Lovelace');
	});

	it('tries a new picture after one failed', async () => {
		const { image, rerender } = await setup({ src: brokenPicture });
		await expect.poll(image).toBeNull();

		await rerender({ src: picture() });
		await settled(image);

		expect(image()).toHaveAttribute('src', picture());
		expect(isOnTop(image()!)).toBe(true);
	});

	it('falls back to the initials when a loaded picture is swapped for one that fails', async () => {
		const { initials, image, rerender } = await setup({ src: brokenPicture });
		await expect.poll(image).toBeNull();
		await rerender({ src: picture() });
		await settled(image);

		await rerender({ src: otherBrokenPicture });

		await expect.poll(image).toBeNull();
		expect(isOnTop(initials())).toBe(true);
	});

	it('hides the initials behind a picture with transparency once it loads', async () => {
		const { image } = await setup({ src: picture('transparent') });
		await settled(image);

		await expect.element(page.getByText('AL', { exact: true })).not.toBeInTheDocument();
	});

	it('shows no picture for an empty source', async () => {
		const { initials, image } = await setup({ src: '' });

		expect(image()).toBeNull();
		expect(isOnTop(initials())).toBe(true);
	});

	it('shows initials the consumer sets', async () => {
		await setup({ initials: 'Dr' });

		await expect.element(page.getByText('Dr', { exact: true })).toBeVisible();
		await expect.element(page.getByText('AL', { exact: true })).not.toBeInTheDocument();
	});

	it('follows a new name from the parent', async () => {
		const { rerender } = await setup();

		await rerender({ name: 'Grace Hopper' });

		await expect.element(page.getByRole('img', { name: 'Grace Hopper' })).toBeVisible();
		await expect.element(page.getByText('GH', { exact: true })).toBeVisible();
	});

	it('is hidden from assistive technology when decorative', async () => {
		const { initials } = await setup({ decorative: true });
		// No role to query a decorative avatar by, so it's reached from its initials.
		const avatar = initials().parentElement!;

		expect(avatar).toHaveAttribute('aria-hidden', 'true');
		expect(avatar).not.toHaveAttribute('role');
		expect(avatar).not.toHaveAttribute('aria-label');
		expect(page.getByRole('img').all()).toHaveLength(0);
	});

	it('is hidden from assistive technology while its name is empty', async () => {
		await setup({ name: ' ', initials: 'AL' });
		// No role to query a hidden avatar by, so it's reached from its initials.
		const avatar = page.getByText('AL', { exact: true }).element().parentElement!;

		expect(avatar).toHaveAttribute('aria-hidden', 'true');
		expect(avatar).not.toHaveAttribute('role');
		expect(avatar).not.toHaveAttribute('aria-label');
	});

	it('takes its name from a consumer aria-labelledby while its own is empty', async () => {
		addToBody('<p id="author">Written by Ada Lovelace</p>');
		await setup({ name: '', 'aria-labelledby': 'author' });

		await expect
			.element(page.getByRole('img', { name: 'Written by Ada Lovelace' }))
			.not.toHaveAttribute('aria-hidden');
	});

	it('takes its name from a consumer aria-labelledby', async () => {
		addToBody('<p id="author">Written by Ada Lovelace</p>');
		await setup({ 'aria-labelledby': 'author' });

		await expect.element(page.getByRole('img', { name: 'Written by Ada Lovelace' })).toBeVisible();
	});

	it('is passed over by Tab', async () => {
		await setup({}, betweenButtons());

		await userEvent.click(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('is a circle, 2.5rem across, that clips its picture', async () => {
		const { avatar, image } = await setup({ src: picture() });
		await settled(image);
		const box = rect(avatar.element());

		expect(box.width).toBe(40);
		expect(box.height).toBe(40);
		expect(getComputedStyle(avatar.element()).borderTopLeftRadius).toBe('50%');
		expect(getComputedStyle(avatar.element()).overflow).toBe('hidden');
		expect(rect(image()!)).toEqual(box);
	});

	it('sizes itself in rem, following the root font size', async () => {
		document.documentElement.style.fontSize = '20px';
		onTestFinished(() => {
			document.documentElement.style.removeProperty('font-size');
		});
		const { avatar } = await setup();

		expect(rect(avatar.element()).width).toBe(50);
	});

	it('fills the avatar with the picture, cropping one that isn’t square', async () => {
		const { image } = await setup({ src: picture(undefined, { width: 128, height: 64 }) });
		await settled(image);

		expect(getComputedStyle(image()!).objectFit).toBe('cover');
	});

	it('keeps its circle in a flex row that stretches its items', async () => {
		const row = addToBody(
			'<div style="display: flex; inline-size: 120px"><p style="margin: 0">A comment long enough to wrap onto several lines</p></div>'
		);
		const { avatar } = await setup({}, row as HTMLElement);
		const box = rect(avatar.element());

		expect(rect(row).height).toBeGreaterThan(40);
		expect(box.width).toBe(40);
		expect(box.height).toBe(40);
	});

	it('keeps its size in a flex row or column too small for it', async () => {
		const row = addToBody(
			'<div style="display: flex; inline-size: 60px"><p style="flex: none; inline-size: 60px; margin: 0">Text</p></div>'
		);
		const column = addToBody(
			'<div style="display: flex; flex-direction: column; block-size: 20px"></div>'
		);
		await setup({}, row as HTMLElement);
		await setup({ name: 'Grace Hopper' }, column as HTMLElement);
		const inRow = page.getByRole('img', { name: 'Ada Lovelace' }).element();
		const inColumn = page.getByRole('img', { name: 'Grace Hopper' }).element();

		expect(rect(inRow)).toMatchObject({ width: 40, height: 40 });
		expect(rect(inColumn)).toMatchObject({ width: 40, height: 40 });
	});

	it('takes its size from --avatar-size, such as a line of the text it sits in', async () => {
		const line = addToBody('<p style="font-size: 16px; line-height: 24px"></p>');
		const { avatar } = await setup({ style: '--avatar-size: 1lh' }, line as HTMLElement);
		const box = rect(avatar.element());

		expect(box.width).toBe(24);
		expect(box.height).toBe(24);
	});

	it('keeps the initials legible in a small avatar', async () => {
		const { initials } = await setup({ style: '--avatar-size: 24px' });

		expect(getComputedStyle(initials()).fontSize).toBe('12px');
	});

	it('fits the initials inside an avatar too small for legible ones', async () => {
		const { avatar, initials } = await setup({ style: '--avatar-size: 16px' });

		expect(getComputedStyle(initials()).fontSize).toBe('8px');
		expect(rect(initials()).width).toBeLessThanOrEqual(rect(avatar.element()).width);
	});

	it('centers the initials and sizes them to the avatar', async () => {
		addToBody('<style>.large { --avatar-size: 100px }</style>');
		const { avatar, initials } = await setup({ class: 'large' });
		const box = rect(avatar.element());
		const center = centerOf(initials());

		expect(box.height).toBe(100);
		expect(getComputedStyle(initials()).fontSize).toBe('40px');
		expect(center.x).toBeCloseTo(box.left + 50, 0);
		expect(center.y).toBeCloseTo(box.top + 50, 0);
	});

	it('sits in a line of text, centered on it, when showing a picture', async () => {
		const line = addToBody('<p style="font-size: 16px; line-height: 60px">Written by </p>');
		// A picture, since initials would give the avatar a baseline of its own to align by.
		const { avatar, image } = await setup({ src: picture() }, line as HTMLElement);
		await settled(image);
		await expect.element(page.getByText('AL', { exact: true })).not.toBeInTheDocument();
		const words = textRect(line.firstChild!);
		const box = rect(avatar.element());

		expect(box.left).toBeGreaterThanOrEqual(words.right - 1);
		expect(box.top).toBeLessThan(words.bottom);
		expect(Math.abs(centerOf(avatar.element()).y - (words.top + words.height / 2))).toBeLessThan(4);
	});

	it('draws the initials in the text color on a tint of the accent', async () => {
		const { avatar } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-bg', 'oklch(100% 0 none)');
		overrideToken('--ui-color-fg', 'oklch(20% 0.02 30)');
		const style = getComputedStyle(avatar.element());

		expect(style.color).toBe('oklch(0.2 0.02 30)');
		expect(style.backgroundColor).toBe('oklch(0.925 0.03 140)');
	});

	it('outlines its shape in the text color in forced colors mode', async () => {
		await forceColors();
		const { avatar } = await setup();
		const style = getComputedStyle(avatar.element());

		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineWidth).toBe('1px');
		expect(style.outlineColor).toBe(systemColors('CanvasText')[0]);
	});

	it('outlines its shape one border width wide, inside its box', async () => {
		await forceColors();
		overrideToken('--ui-border-width', '3px');
		const { avatar } = await setup();
		const style = getComputedStyle(avatar.element());

		expect(style.outlineWidth).toBe('3px');
		expect(style.outlineOffset).toBe('-3px');
	});

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit')(
		'draws the initials in the forced text color on the forced background',
		async () => {
			await forceColors();
			const { avatar } = await setup();
			const style = getComputedStyle(avatar.element());

			expect(style.color).toBe(systemColors('CanvasText')[0]);
			expect(style.backgroundColor).toBe(systemColors('Canvas')[0]);
		}
	);

	it('draws no outline outside forced colors mode', async () => {
		const { avatar } = await setup();

		expect(getComputedStyle(avatar.element()).outlineStyle).toBe('none');
	});

	it('takes the surrounding font family and style', async () => {
		const wrapper = fontWrapper();
		const { initials } = await setup({}, wrapper);
		const [family, , style] = fontOf(initials());

		expect([family, style]).toEqual([fontOf(wrapper)[0], fontOf(wrapper)[2]]);
	});
});

describe('Avatar attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { avatar } = await setup({
			class: ['ringed', { hidden: false }],
			style: '--avatar-size: 64px'
		});

		await expect.element(avatar).toHaveClass('avatar', 'ringed');
		await expect.element(avatar).not.toHaveClass('hidden');
		expect(rect(avatar.element())).toMatchObject({ width: 64, height: 64 });
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.square { border-radius: 4px }</style>');
		const { avatar } = await setup({ class: 'square' });

		expect(getComputedStyle(avatar.element()).borderTopLeftRadius).toBe('4px');
	});

	it('passes other attributes to the avatar', async () => {
		const { avatar } = await setup({ id: 'ada', 'data-testid': 'author' });

		await expect.element(avatar).toHaveAttribute('id', 'ada');
		await expect.element(avatar).toHaveAttribute('data-testid', 'author');
	});

	it('binds ref to the avatar', async () => {
		let ref: HTMLSpanElement | null | undefined;
		await render(Avatar, {
			name: 'Ada Lovelace',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('img').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<AvatarProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'presentation' },
			// @ts-expect-error `aria-label` is owned: the name is.
			{ 'aria-label': 'Someone' },
			// @ts-expect-error `aria-hidden` is owned: `decorative` is.
			{ 'aria-hidden': 'true' },
			// @ts-expect-error `children` is owned: an image's children are presentational.
			{ children: undefined }
		];
		const { avatar } = await setup(Object.assign({}, ...owned) as Partial<AvatarProps>);

		await expect.element(avatar).toHaveAccessibleName('Ada Lovelace');
		await expect.element(avatar).not.toHaveAttribute('aria-hidden');
	});
});
