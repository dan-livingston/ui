import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, server } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Kbd, type KbdProps } from '#lib';
import KbdInButtonFixture from '../fixtures/KbdInButtonFixture.svelte';
import { expectVisuallyHidden } from '../fixtures/visually-hidden.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

type Props = ComponentProps<typeof Kbd>;

async function setup(props: Partial<Props> = {}, target?: HTMLElement) {
	const result = await render(Kbd, {
		target: target ?? (addToBody('<p></p>') as HTMLElement),
		props: { keys: ['Ctrl', 'K'], ...props }
	});
	const kbd = result.container.querySelector<HTMLElement>(':scope > kbd')!;
	return { ...result, kbd, keys: [...kbd.querySelectorAll<HTMLElement>(':scope > kbd')] };
}

describe('Kbd', () => {
	it('nests a kbd for each key, in order, inside a kbd for the combination', async () => {
		const { keys } = await setup({ keys: ['Ctrl', 'Shift', 'P'] });

		expect(keys.map((key) => key.textContent)).toEqual(['Ctrl', 'Shift', 'P']);
	});

	it('puts a space between keys and none inside them, so they read as separate words', async () => {
		const { kbd } = await setup();

		expect(kbd.textContent).toBe('Ctrl K');
	});

	it('reads its keys as part of the text around it', async () => {
		await render(KbdInButtonFixture, { keys: ['Ctrl', 'K'] });

		await expect.element(page.getByRole('button')).toHaveAccessibleName('Commands Ctrl K');
	});

	it('reads a spoken name in place of a key’s label', async () => {
		await render(KbdInButtonFixture, { keys: [{ label: '⌘', name: 'Command' }, 'K'] });

		await expect.element(page.getByRole('button')).toHaveAccessibleName('Commands Command K');
	});

	it('shows a key’s label, not its spoken name', async () => {
		const { keys } = await setup({ keys: [{ label: '⌘', name: 'Command' }, 'K'] });
		const label = page.getByText('⌘').element();
		const name = page.getByText('Command').element();

		expect(label).toHaveAttribute('aria-hidden', 'true');
		expect(rect(label).width).toBeGreaterThan(1);
		expectVisuallyHidden(name, keys[0]);
	});

	it('leaves the name of a control that hides it with aria-hidden', async () => {
		await render(KbdInButtonFixture, { keys: ['Ctrl', 'K'], 'aria-hidden': 'true' });

		await expect.element(page.getByRole('button')).toHaveAccessibleName('Commands');
	});

	it('follows new keys from the parent', async () => {
		const { kbd, rerender } = await setup();

		await rerender({ keys: [{ label: '⌘', name: 'Command' }, 'K'] });

		expect(kbd.textContent).toBe('⌘Command K');
	});

	it('keeps a combination on one line', async () => {
		const target = addToBody('<p style="inline-size: 1px"></p>') as HTMLElement;
		const { keys } = await setup({ keys: ['Ctrl', 'Shift', 'K'] }, target);

		expect(new Set(keys.map((key) => rect(key).top)).size).toBe(1);
	});

	it('doesn’t make a Button taller', async () => {
		await render(KbdInButtonFixture, { keys: ['Ctrl', 'K'], withPlainButton: true });

		expect(rect(page.getByRole('button', { name: /Ctrl K/ }).element()).height).toBe(
			rect(page.getByRole('button', { name: 'Plain' }).element()).height
		);
	});

	it('doesn’t make a line of running text taller', async () => {
		const plain = addToBody('<p>Press Ctrl K to search.</p>');
		const target = addToBody('<p></p>') as HTMLElement;
		await setup({}, target);

		expect(rect(target).height).toBe(rect(plain).height);
	});

	it('draws each key at the text’s size and font, framed in a translucent text color', async () => {
		const target = addToBody(
			'<p style="font: 20px serif; color: oklch(40% 0.1 30)"></p>'
		) as HTMLElement;
		const { keys } = await setup({}, target);
		const key = getComputedStyle(keys[0]);

		expect(key.fontFamily).toBe('serif');
		expect(key.fontSize).toBe('17.5px');
		expect(key.color).toBe('oklch(0.4 0.1 30)');
		expect(key.borderTopColor).toBe('oklch(0.4 0.1 30 / 0.4)');
	});

	it('draws its keys’ frames with the border width and small radius tokens', async () => {
		const { keys } = await setup();
		overrideToken('--ui-border-width', '3px');
		overrideToken('--ui-radius-sm', '7px');
		const key = getComputedStyle(keys[1]);

		expect(key.borderTopWidth).toBe('3px');
		expect(key.borderTopStyle).toBe('solid');
		expect(key.borderStartStartRadius).toBe('7px');
	});

	// Safari has no forced colors mode, and WebKit's emulation never replaces author colors.
	it.skipIf(server.browser === 'webkit')(
		'frames its keys in the forced text color in forced colors mode',
		async () => {
			await forceColors();
			const { keys } = await setup();
			const key = getComputedStyle(keys[0]);

			expect(key.borderTopColor).toBe(systemColors('CanvasText')[0]);
		}
	);

	it('keeps its keys’ frames solid and a border wide in forced colors mode', async () => {
		await forceColors();
		const { keys } = await setup();
		const key = getComputedStyle(keys[0]);

		expect(key.borderTopStyle).toBe('solid');
		expect(key.borderTopWidth).toBe('1px');
	});

	it('frames a narrow key at least as wide as it is tall', async () => {
		const { keys } = await setup({ keys: ['Ctrl', 'I'] });
		const key = rect(keys[1]);

		expect(key.width).toBeGreaterThanOrEqual(key.height);
	});
});

describe('Kbd attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { kbd } = await setup({
			class: ['shortcut', { hidden: false }],
			style: 'margin-inline-start: 12px'
		});

		expect(kbd).toHaveClass('kbd', 'shortcut');
		expect(kbd).not.toHaveClass('hidden');
		expect(getComputedStyle(kbd).marginInlineStart).toBe('12px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.loose { white-space: normal }</style>');
		const { kbd } = await setup({ class: 'loose' });

		expect(getComputedStyle(kbd).whiteSpace).toBe('normal');
	});

	it('passes other attributes to the outer kbd', async () => {
		const { kbd } = await setup({ id: 'shortcut', title: 'Open commands' });

		expect(kbd).toHaveAttribute('id', 'shortcut');
		expect(kbd).toHaveAttribute('title', 'Open commands');
	});

	it('binds ref to the outer kbd', async () => {
		let ref: HTMLElement | null | undefined;
		const { container } = await render(Kbd, {
			target: addToBody('<p></p>') as HTMLElement,
			props: {
				keys: ['K'],
				get ref() {
					return ref;
				},
				set ref(element) {
					ref = element;
				}
			}
		});

		expect(ref).toBe(container.querySelector(':scope > kbd'));
	});

	it('keeps the children it owns', async () => {
		// @ts-expect-error `children` is owned: the keys are the content.
		const owned: Partial<KbdProps> = { children: undefined };
		const { kbd } = await setup(owned);

		expect(kbd.textContent).toBe('Ctrl K');
	});
});
