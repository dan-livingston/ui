import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { ToggleGroup, type ToggleGroupProps } from '#lib';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { tabInto } from '../fixtures/focus.js';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { textsOf } from '../fixtures/element-texts.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { strongLabel } from '../fixtures/labelled-snippets.js';
import { rect } from '../fixtures/rect.js';
import { scrolledPage, unscrolledPage } from '../fixtures/scroll.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { planets } from '../fixtures/planets.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(
	props: Partial<ComponentProps<typeof ToggleGroup>> = {},
	target?: HTMLElement
) {
	const onchange = vi.fn();
	const result = await render(ToggleGroup, {
		target,
		props: { label: 'Planets', items: planets, onchange, ...props }
	});
	const group = page.getByRole('toolbar', { name: 'Planets' });
	const button = (name: string) => page.getByRole('button', { name });
	return { ...result, group, button, onchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

async function expectPressed({ button }: Setup, ...names: string[]) {
	for (const { label } of planets) {
		await expect
			.element(button(label))
			.toHaveAttribute('aria-pressed', String(names.includes(label)));
	}
}

describe('ToggleGroup', () => {
	it('renders a named group of toggle buttons that do not submit, none pressed', async () => {
		const context = await setup();

		expect(textsOf(page.getByRole('button').elements())).toEqual(planets.map(({ label }) => label));
		for (const { label } of planets) {
			await expect.element(context.button(label)).toHaveAttribute('type', 'button');
		}
		await expectPressed(context);
	});

	it('presses the item the value names', async () => {
		const context = await setup({ value: ['venus'] });

		await expectPressed(context, 'Venus');
	});

	it('exposes its orientation, horizontal unless set', async () => {
		const { group, rerender } = await setup();
		await expect.element(group).toHaveAttribute('aria-orientation', 'horizontal');

		await rerender({ orientation: 'vertical' });

		await expect.element(group).toHaveAttribute('aria-orientation', 'vertical');
	});

	describe('single', () => {
		it('presses a clicked item and reports it', async () => {
			const context = await setup();

			await context.button('Venus').click();

			await expectPressed(context, 'Venus');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['venus']);
		});

		it('releases the item pressed before when another is pressed', async () => {
			const context = await setup({ value: ['mercury'] });

			await context.button('Mars').click();

			await expectPressed(context, 'Mars');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['mars']);
		});

		it('releases the pressed item when it is clicked', async () => {
			const context = await setup({ value: ['mercury'] });

			await context.button('Mercury').click();

			await expectPressed(context);
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith([]);
		});

		it('presses an item the value names after the pressed one, releasing it', async () => {
			const context = await setup({ value: ['mars', 'mercury'] });

			await context.button('Mars').click();

			await expectPressed(context, 'Mars');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['mars']);
		});

		it('releases a pressed disabled item when another is pressed', async () => {
			const context = await setup({ value: ['earth'] });

			await context.button('Mercury').click();

			await expectPressed(context, 'Mercury');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['mercury']);
		});

		it('presses only the first item the value names', async () => {
			const context = await setup({ value: ['mars', 'mercury'] });

			await expectPressed(context, 'Mercury');
		});
	});

	describe('multiple', () => {
		it('presses every item the value names', async () => {
			const context = await setup({ multiple: true, value: ['mars', 'mercury'] });

			await expectPressed(context, 'Mercury', 'Mars');
		});

		it('adds a clicked item to those pressed and reports them in item order', async () => {
			const context = await setup({ multiple: true, value: ['mars'] });

			await context.button('Mercury').click();

			await expectPressed(context, 'Mercury', 'Mars');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['mercury', 'mars']);
		});

		it('releases a clicked pressed item, keeping the others', async () => {
			const context = await setup({ multiple: true, value: ['mercury', 'venus'] });

			await context.button('Mercury').click();

			await expectPressed(context, 'Venus');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['venus']);
		});
	});

	it.each(['{Enter}', '[Space]'])('toggles the focused item with %s', async (key) => {
		const context = await setup({ multiple: true });
		await tabInto(context.group);

		await userEvent.keyboard(key);
		await expectPressed(context, 'Mercury');
		await userEvent.keyboard(key);

		await expectPressed(context);
		await expect.element(context.button('Mercury')).toHaveFocus();
		expect(context.onchange.mock.calls).toEqual([[['mercury']], [[]]]);
	});

	it('disables a disabled item, ignoring clicks', async () => {
		const context = await setup();

		await expect.element(context.button('Earth')).toBeDisabled();
		await context.button('Earth').click({ force: true });

		await expectPressed(context);
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('disables every item when disabled, leaving no tab stop', async () => {
		const target = betweenButtons();
		const context = await setup({ disabled: true, value: ['mercury'] }, target);

		for (const { label } of planets) {
			await expect.element(context.button(label)).toBeDisabled();
		}
		await userEvent.click(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	describe('tab stop', () => {
		it('enters the group at the first item when none is pressed, and leaves it with Tab', async () => {
			const target = betweenButtons();
			const context = await setup({}, target);
			await userEvent.click(page.getByRole('button', { name: 'Before' }));

			await userEvent.tab();
			await expect.element(context.button('Mercury')).toHaveFocus();

			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('enters the group at the first pressed item', async () => {
			const context = await setup({ multiple: true, value: ['mars', 'venus'] });

			await userEvent.tab();

			await expect.element(context.button('Venus')).toHaveFocus();
		});

		it('returns to the item last focused when focus comes back to the group', async () => {
			const target = betweenButtons();
			const context = await setup({ value: ['mercury'] }, target);
			await userEvent.click(page.getByRole('button', { name: 'Before' }));
			await tabInto(context.group);
			await userEvent.keyboard('{End}');
			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();

			await userEvent.tab({ shift: true });

			await expect.element(context.button('Mars')).toHaveFocus();
			await expectPressed(context, 'Mercury');
		});

		it('puts only one item in the tab order as focus moves', async () => {
			const context = await setup();
			await tabInto(context.group);

			await userEvent.keyboard('{ArrowRight}');

			const tabbable = planets.map(({ label }) =>
				context.button(label).element().getAttribute('tabindex')
			);
			expect(tabbable).toEqual(['-1', '0', '-1', '-1']);
		});
	});

	describe('arrow keys', () => {
		it.each([
			['ArrowRight', 'Mercury', 'Venus'],
			['ArrowRight', 'Venus', 'Mars'],
			['ArrowRight', 'Mars', 'Mercury'],
			['ArrowLeft', 'Mercury', 'Mars'],
			['ArrowLeft', 'Mars', 'Venus'],
			['Home', 'Mars', 'Mercury'],
			['End', 'Mercury', 'Mars']
		])('%s moves from %s to %s without pressing it', async (key, from, to) => {
			const context = await setup({ value: [from.toLowerCase()] });
			await tabInto(context.group);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.button(to)).toHaveFocus();
			await expectPressed(context, from);
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const context = await setup();
			const expectUnscrolled = unscrolledPage();
			await tabInto(context.group);

			await userEvent.keyboard('{End}');

			await expect.element(context.button('Mars')).toHaveFocus();
			await expectUnscrolled();
		});

		it.each(['ArrowDown', 'ArrowUp'])(
			'leaves %s to the browser in a horizontal group',
			async (key) => {
				const context = await setup();
				await tabInto(context.group);
				const position = scrolledPage();
				const before = position();

				await userEvent.keyboard(`{${key}}`);

				await expect.element(context.button('Mercury')).toHaveFocus();
				await expect.poll(position).not.toEqual(before);
			}
		);

		it.each(['Alt', 'Control', 'Meta'])(
			'leaves arrows held with %s to the browser',
			async (key) => {
				const context = await setup();
				await tabInto(context.group);
				const allowed = keyDefaultAllowed();

				await userEvent.keyboard(`{${key}>}{ArrowRight}`);
				expect(allowed()).toBe(true);
				await userEvent.keyboard(`{/${key}}`);

				await expect.element(context.button('Mercury')).toHaveFocus();
			}
		);
	});

	describe('vertical', () => {
		it.each([
			['ArrowDown', 'Venus', 'Mars'],
			['ArrowUp', 'Mercury', 'Mars']
		])('%s moves from %s to %s', async (key, from, to) => {
			const context = await setup({ orientation: 'vertical', value: [from.toLowerCase()] });
			await tabInto(context.group);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.button(to)).toHaveFocus();
		});

		it.each(['ArrowRight', 'ArrowLeft'])('leaves %s to the browser', async (key) => {
			const context = await setup({ orientation: 'vertical' });
			await tabInto(context.group);
			const position = scrolledPage();
			const before = position();

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.button('Mercury')).toHaveFocus();
			await expect.poll(position).not.toEqual(before);
		});

		it('stacks its items in a column of one width', async () => {
			const { button } = await setup({ orientation: 'vertical' });

			const [mercury, venus] = [rect(button('Mercury').element()), rect(button('Venus').element())];
			expect(venus.top).toBeGreaterThanOrEqual(mercury.bottom);
			expect(venus.left).toBe(mercury.left);
			expect(venus.width).toBe(mercury.width);
		});
	});

	describe('right to left', () => {
		it.each([
			['ArrowLeft', 'Venus'],
			['ArrowRight', 'Mars']
		])('%s moves toward the end of the line in right-to-left text', async (key, to) => {
			rightToLeftPage();
			const context = await setup();
			await tabInto(context.group);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.button(to)).toHaveFocus();
		});

		it('follows the direction of a right-to-left subtree', async () => {
			const context = await setup({}, addToBody('<div dir="rtl"></div>') as HTMLElement);
			await tabInto(context.group);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.button('Venus')).toHaveFocus();
		});
	});

	it('renders items through the item snippet, keeping their labels as their names', async () => {
		const context = await setup({ item: strongLabel });

		const content = context.button('Venus').element().firstElementChild!;
		expect(content.tagName).toBe('STRONG');
		await expect.element(context.button('Venus')).toHaveAttribute('aria-label', 'Venus');
		await context.button('Venus').click();
		await expectPressed(context, 'Venus');
	});

	it('writes the pressed values back through bind:value', async () => {
		let bound: string[] | undefined = ['mercury'];
		await render(ToggleGroup, {
			label: 'Planets',
			items: planets,
			multiple: true,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});

		await page.getByRole('button', { name: 'Venus' }).click();

		expect(bound).toEqual(['mercury', 'venus']);
	});

	it('shows a value set by the parent without reporting it', async () => {
		const context = await setup();

		await context.rerender({ value: ['mars'] });

		await expectPressed(context, 'Mars');
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('fills a pressed item with the accent, its text in the background color', async () => {
		const { button } = await setup({ value: ['mercury'] });
		overrideAccent();
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');

		const pressed = getComputedStyle(button('Mercury').element());
		expect([pressed.backgroundColor, pressed.color]).toEqual([
			'oklch(0.5 0.2 140)',
			'oklch(0.98 0.01 90)'
		]);
		expect(getComputedStyle(button('Venus').element()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
	});

	it('keeps a pressed item filled with the accent while hovered', async () => {
		const { button } = await setup({ value: ['mercury'] });
		overrideAccent();
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');

		await userEvent.hover(button('Mercury'));

		const pressed = getComputedStyle(button('Mercury').element());
		expect([pressed.backgroundColor, pressed.color]).toEqual([
			'oklch(0.5 0.2 140)',
			'oklch(0.98 0.01 90)'
		]);
	});

	it('marks a pressed item with the system selection colors in forced colors mode', async () => {
		await forceColors();
		const { button } = await setup({ value: ['mercury'] });

		const selected = systemColors('SelectedItem', 'SelectedItemText');
		const style = getComputedStyle(button('Mercury').element());
		expect([style.backgroundColor, style.color]).toEqual(selected);
		expect(getComputedStyle(button('Venus').element()).backgroundColor).not.toBe(selected[0]);
	});

	it('frames its items with a border that survives forced colors mode', async () => {
		await forceColors();
		const { group } = await setup();

		const style = getComputedStyle(group.element());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopWidth).toBe('1px');
	});

	it('draws a focus ring in the accent color on the focused item', async () => {
		const context = await setup();
		overrideAccent();

		await tabInto(context.group);

		expectAccentFocusRing(context.button('Mercury').element());
	});

	it('tints an item on hover, unless disabled', async () => {
		const { button } = await setup();
		overrideAccent();

		await expectAccentHoverTint(button('Venus'));

		await userEvent.hover(button('Earth'), { force: true });
		expect(getComputedStyle(button('Earth').element()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
	});

	it('dims a disabled item', async () => {
		const { button } = await setup();

		const style = getComputedStyle(button('Earth').element());
		expect(style.opacity).toBe('0.5');
		expect(style.cursor).toBe('not-allowed');
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		const { button } = await setup({}, wrapper);

		expect(fontOf(button('Venus').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { group, button } = await setup();
		overrideToken('--ui-space-3', '20px');
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');

		expect(getComputedStyle(button('Venus').element()).paddingInlineStart).toBe('20px');
		expect(getComputedStyle(group.element()).borderTopColor).toBe('oklch(0.6 0.1 30)');
	});
});

describe('ToggleGroup attributes', () => {
	it('takes its name from a visible label through aria-labelledby', async () => {
		addToBody('<h2 id="style-heading">Formatting</h2>');
		await setup({ label: undefined, 'aria-labelledby': 'style-heading' });

		const group = page.getByRole('toolbar');
		await expect.element(group).toHaveAccessibleName('Formatting');
		await expect.element(group).not.toHaveAttribute('aria-label');
	});

	it('merges a consumer class with its own and puts it and style on the group', async () => {
		const { group } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect([...group.element().classList]).toEqual(
			expect.arrayContaining(['toggle-group', 'wide'])
		);
		expect(group.element().classList).not.toContain('hidden');
		expect(getComputedStyle(group.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.flat { border-style: none }</style>');
		const { group } = await setup({ class: 'flat' });

		expect(getComputedStyle(group.element()).borderTopStyle).toBe('none');
	});

	it('passes other attributes to the group', async () => {
		const { group } = await setup({ id: 'text-style', 'data-testid': 'styles' });

		await expect.element(group).toHaveAttribute('id', 'text-style');
		await expect.element(group).toHaveAttribute('data-testid', 'styles');
	});

	it('binds ref to the group', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(ToggleGroup, {
			label: 'Planets',
			items: planets,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('toolbar', { name: 'Planets' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<ToggleGroupProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'group' },
			// @ts-expect-error `aria-orientation` is owned.
			{ 'aria-orientation': 'vertical' },
			// @ts-expect-error `aria-label` is owned.
			{ 'aria-label': 'Other' }
		];
		const { group } = await setup(Object.assign({}, ...owned) as Partial<ToggleGroupProps>);

		await expect.element(group).toHaveAttribute('role', 'toolbar');
		await expect.element(group).toHaveAttribute('aria-orientation', 'horizontal');
		await expect.element(group).toHaveAttribute('aria-label', 'Planets');
	});

	it('runs a consumer onkeydown before its own', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			expect(event.defaultPrevented).toBe(false);
		});
		const context = await setup({ onkeydown });
		await tabInto(context.group);

		await userEvent.keyboard('{ArrowRight}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		await expect.element(context.button('Venus')).toHaveFocus();
	});

	it('skips its own keys when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onkeydown });
		await tabInto(context.group);

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(context.button('Mercury')).toHaveFocus();
	});

	it('passes through handlers it does not use', async () => {
		const onfocusin = vi.fn();
		await setup({ onfocusin });

		await userEvent.tab();

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('does not submit its form when an item is pressed', async () => {
		const { form, onsubmit } = formOnPage();
		const { button } = await setup({}, form);

		await button('Venus').click();
		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
	});
});
