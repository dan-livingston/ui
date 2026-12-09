import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Tabs, type TabsItem, type TabsProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { formOnPage } from '../fixtures/form.js';
import { planets } from '../fixtures/planets.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

const panel = createRawSnippet((tab: () => TabsItem) => ({
	render: () => `<p>${tab().label} panel</p>`
}));

async function setup(props: Partial<ComponentProps<typeof Tabs>> = {}, target?: HTMLElement) {
	const onchange = vi.fn();
	const result = await render(Tabs, {
		target,
		props: { label: 'Planets', tabs: planets, panel, onchange, ...props }
	});
	const tablist = page.getByRole('tablist', { name: 'Planets' });
	const tab = (name: string) => page.getByRole('tab', { name });
	const tabpanel = (name: string) => page.getByRole('tabpanel', { name });
	return { ...result, tablist, tab, tabpanel, onchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

async function expectSelected({ tab, tabpanel }: Setup, name: string) {
	await expect.element(tab(name)).toHaveAttribute('aria-selected', 'true');
	await expect.element(tab(name)).toHaveAttribute('tabindex', '0');
	await expect.element(tabpanel(name)).toBeVisible();
	await expect.element(tabpanel(name)).toHaveTextContent(`${name} panel`);
	const others = planets.filter(({ label }) => label !== name);
	for (const other of others) {
		await expect.element(tab(other.label)).toHaveAttribute('aria-selected', 'false');
		await expect.element(tab(other.label)).toHaveAttribute('tabindex', '-1');
	}
	expect(page.getByRole('tabpanel').all()).toHaveLength(1);
}

/**
 * Makes the page scrollable both ways and scrolls it partway, so a key the browser scrolls with
 * moves it either way. Returns the scroll position.
 */
function scrolledPage() {
	addToBody('<div style="block-size: 300vh; inline-size: 300vw"></div>');
	const scroller = document.scrollingElement!;
	scroller.scrollTo(200, 200);
	return () => [scroller.scrollLeft, scroller.scrollTop];
}

/**
 * Whether the last key pressed reached the page with its default action still allowed. For keys
 * whose default action a test can't observe, such as Alt+Left going back.
 */
function keyDefaultAllowed() {
	let allowed: boolean | undefined;
	const onkeydown = (event: KeyboardEvent) => {
		allowed = !event.defaultPrevented;
	};
	window.addEventListener('keydown', onkeydown);
	onTestFinished(() => {
		window.removeEventListener('keydown', onkeydown);
	});
	return () => allowed;
}

/** Focuses the selected tab from the page, as a keyboard user does. */
async function focusTablist({ tablist }: Setup) {
	await userEvent.tab();
	expect(tablist.element().contains(document.activeElement)).toBe(true);
}

describe('Tabs', () => {
	it('renders a named tablist whose tabs control panels named after them', async () => {
		const context = await setup();

		await expect.element(context.tablist).toHaveAttribute('aria-orientation', 'horizontal');
		expect(
			page
				.getByRole('tab')
				.all()
				.map((tab) => tab.element().textContent)
		).toEqual(planets.map(({ label }) => label));
		await expect
			.element(context.tab('Mercury'))
			.toHaveAttribute('aria-controls', context.tabpanel('Mercury').element().id);
		await expectSelected(context, 'Mercury');
	});

	it('selects the tab the value names', async () => {
		const context = await setup({ value: 'mars' });

		await expectSelected(context, 'Mars');
	});

	it('selects the first enabled tab when the value names a disabled one', async () => {
		const context = await setup({ value: 'earth' });

		await expectSelected(context, 'Mercury');
	});

	it('selects a tab on a click and reports it', async () => {
		const context = await setup();

		await context.tab('Venus').click();

		await expectSelected(context, 'Venus');
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith('venus');
	});

	it.each([
		['set', 'venus', 'Venus'],
		['defaulted', undefined, 'Mercury']
	])('does not report a click on the selected tab when its value is %s', async (_, value, name) => {
		const { tab, onchange } = await setup({ value });

		await tab(name).click();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('disables a disabled tab, ignoring clicks', async () => {
		const context = await setup();

		await expect.element(context.tab('Earth')).toBeDisabled();
		await context.tab('Earth').click({ force: true });

		await expectSelected(context, 'Mercury');
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('enters the tablist at the selected tab, and leaves it for the panel with Tab', async () => {
		const { tab, tabpanel } = await setup({ value: 'venus' });

		await userEvent.tab();
		await expect.element(tab('Venus')).toHaveFocus();

		await userEvent.tab();
		await expect.element(tabpanel('Venus')).toHaveFocus();
	});

	it('returns to the selected tab with Shift+Tab from the panel', async () => {
		const { tab, tabpanel } = await setup({ value: 'mars' });
		await userEvent.tab();
		await userEvent.tab();
		await expect.element(tabpanel('Mars')).toHaveFocus();

		await userEvent.tab({ shift: true });

		await expect.element(tab('Mars')).toHaveFocus();
	});

	describe('automatic activation', () => {
		it.each([
			['ArrowRight', 'Mercury', 'Venus'],
			['ArrowRight', 'Venus', 'Mars'],
			['ArrowRight', 'Mars', 'Mercury'],
			['ArrowLeft', 'Mercury', 'Mars'],
			['ArrowLeft', 'Mars', 'Venus'],
			['Home', 'Mars', 'Mercury'],
			['End', 'Mercury', 'Mars']
		])('%s moves from %s to %s, selecting it', async (key, from, to) => {
			const context = await setup({ value: from.toLowerCase() });
			await focusTablist(context);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.tab(to)).toHaveFocus();
			await expectSelected(context, to);
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(to.toLowerCase());
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const context = await setup();
			addToBody('<div style="block-size: 300vh"></div>');
			await focusTablist(context);

			await userEvent.keyboard('{End}');

			await expect.element(context.tab('Mars')).toHaveFocus();
			expect(document.scrollingElement!.scrollTop).toBe(0);
		});

		it.each(['ArrowDown', 'ArrowUp'])('ignores %s in a horizontal tablist', async (key) => {
			const context = await setup();
			await focusTablist(context);
			const position = scrolledPage();
			const before = position();

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.tab('Mercury')).toHaveFocus();
			expect(context.onchange).not.toHaveBeenCalled();
			await expect.poll(position).not.toEqual(before);
		});

		it.each(['Alt', 'Control', 'Meta'])(
			'leaves arrows held with %s to the browser',
			async (key) => {
				const context = await setup();
				await focusTablist(context);
				const allowed = keyDefaultAllowed();

				await userEvent.keyboard(`{${key}>}{ArrowRight}`);
				expect(allowed()).toBe(true);
				await userEvent.keyboard(`{/${key}}`);

				await expect.element(context.tab('Mercury')).toHaveFocus();
				expect(context.onchange).not.toHaveBeenCalled();
			}
		);
	});

	describe('manual activation', () => {
		it('moves focus with the arrows without selecting', async () => {
			const context = await setup({ activation: 'manual' });
			await focusTablist(context);

			await userEvent.keyboard('{ArrowRight}');

			await expect.element(context.tab('Venus')).toHaveFocus();
			await expect.element(context.tab('Mercury')).toHaveAttribute('aria-selected', 'true');
			await expect.element(context.tabpanel('Mercury')).toBeVisible();
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('leaves the tablist with Tab from a focused tab before the selected one', async () => {
			const context = await setup({ activation: 'manual', value: 'mars' });
			await focusTablist(context);
			await userEvent.keyboard('{ArrowRight}');
			await expect.element(context.tab('Mercury')).toHaveFocus();

			await userEvent.tab();

			await expect.element(context.tabpanel('Mars')).toHaveFocus();
		});

		it('leaves the tablist with Shift+Tab from a focused tab after the selected one', async () => {
			// Without a button before the tablist, Shift+Tab leaves the test's frame, and later tests
			// can't Tab back in.
			addToBody('<button type="button">Before</button>');
			const before = page.getByRole('button', { name: 'Before' });
			const context = await setup(
				{ activation: 'manual' },
				addToBody('<div></div>') as HTMLElement
			);
			await userEvent.click(before);
			await focusTablist(context);
			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(context.tab('Mars')).toHaveFocus();

			await userEvent.tab({ shift: true });

			await expect.element(before).toHaveFocus();
		});

		it('returns to the selected tab when focus comes back to the tablist', async () => {
			const context = await setup({ activation: 'manual', value: 'mars' });
			await focusTablist(context);
			await userEvent.keyboard('{ArrowRight}');
			await userEvent.tab();

			await userEvent.tab({ shift: true });

			await expect.element(context.tab('Mars')).toHaveFocus();
			await expectSelected(context, 'Mars');
		});

		it.each(['{Enter}', '[Space]'])('selects the focused tab with %s', async (key) => {
			const context = await setup({ activation: 'manual' });
			await focusTablist(context);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard(key);

			await expect.element(context.tab('Mars')).toHaveFocus();
			await expectSelected(context, 'Mars');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith('mars');
		});
	});

	describe('vertical', () => {
		it.each([
			['ArrowDown', 'Venus', 'Mars'],
			['ArrowUp', 'Mercury', 'Mars']
		])('%s moves from %s to %s', async (key, from, to) => {
			const context = await setup({ orientation: 'vertical', value: from.toLowerCase() });
			await expect.element(context.tablist).toHaveAttribute('aria-orientation', 'vertical');
			await focusTablist(context);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.tab(to)).toHaveFocus();
			await expectSelected(context, to);
		});

		it.each(['ArrowRight', 'ArrowLeft'])('ignores %s', async (key) => {
			const context = await setup({ orientation: 'vertical' });
			await focusTablist(context);
			const position = scrolledPage();
			const before = position();

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.tab('Mercury')).toHaveFocus();
			await expect.poll(position).not.toEqual(before);
		});
	});

	describe('right to left', () => {
		it.each([
			['ArrowLeft', 'Venus'],
			['ArrowRight', 'Mars']
		])('%s moves toward the end of the line in right-to-left text', async (key, to) => {
			rightToLeftPage();
			const context = await setup();
			await focusTablist(context);

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.tab(to)).toHaveFocus();
		});

		it('follows the direction of a right-to-left subtree', async () => {
			const context = await setup({}, addToBody('<div dir="rtl"></div>') as HTMLElement);
			await focusTablist(context);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.tab('Venus')).toHaveFocus();
		});

		it('lays horizontal tabs out from the right', async () => {
			rightToLeftPage();
			const { tab } = await setup();

			const first = tab('Mercury').element().getBoundingClientRect();
			const second = tab('Venus').element().getBoundingClientRect();
			expect(first.left).toBeGreaterThan(second.left);
		});

		it.each([
			['ltr', (list: DOMRect, panel: DOMRect) => list.right <= panel.left],
			['rtl', (list: DOMRect, panel: DOMRect) => list.left >= panel.right]
		] as const)(
			'in %s, puts a vertical tablist at the start of its panel, marked on the panel side',
			async (dir, listBeforePanel) => {
				const { container, tablist, tab, tabpanel } = await setup({ orientation: 'vertical' });
				container.dir = dir;
				overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
				overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');

				const list = tablist.element().getBoundingClientRect();
				expect(listBeforePanel(list, tabpanel('Mercury').element().getBoundingClientRect())).toBe(
					true
				);
				const style = getComputedStyle(tab('Mercury').element());
				const [near, far] = dir === 'ltr' ? ['Right', 'Left'] : ['Left', 'Right'];
				expect(style.getPropertyValue(`border-${near.toLowerCase()}-color`)).toBe(
					'oklch(0.5 0.2 140)'
				);
				expect(style.getPropertyValue(`border-${near.toLowerCase()}-width`)).toBe('2px');
				expect(style.getPropertyValue(`border-${far.toLowerCase()}-style`)).toBe('none');
				expect(style.borderBottomStyle).toBe('none');
				const divider = getComputedStyle(tablist.element());
				expect(divider.getPropertyValue(`border-${near.toLowerCase()}-color`)).toBe(
					'oklch(0.6 0.1 30)'
				);
				expect(divider.borderBottomStyle).toBe('none');
			}
		);
	});

	it('renders tabs through the tab snippet', async () => {
		const tab = createRawSnippet((item: () => TabsItem) => ({
			render: () => `<strong>${item().label}</strong>`
		}));
		const context = await setup({ tab });

		await expect.element(context.tab('Venus')).toHaveTextContent('Venus');
		const content = context.tab('Venus').element().firstElementChild!;
		expect(getComputedStyle(content).fontWeight).toBe('700');
		await context.tab('Venus').click();
		await expectSelected(context, 'Venus');
	});

	it('writes the selected value back through bind:value', async () => {
		let bound: string | undefined = 'mercury';
		await render(Tabs, {
			label: 'Planets',
			tabs: planets,
			panel,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});

		await page.getByRole('tab', { name: 'Mars' }).click();

		expect(bound).toBe('mars');
	});

	it('shows a value set by the parent without reporting it', async () => {
		const context = await setup();

		await context.rerender({ value: 'mars' });

		await expectSelected(context, 'Mars');
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('marks the selected tab with an accent line on the divider under the tablist', async () => {
		const { tablist, tab } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');

		const divider = getComputedStyle(tablist.element());
		expect(divider.borderBottomColor).toBe('oklch(0.6 0.1 30)');
		expect(divider.borderBottomWidth).toBe('1px');

		const selected = getComputedStyle(tab('Mercury').element());
		const other = getComputedStyle(tab('Venus').element());
		expect(selected.borderBottomColor).toBe('oklch(0.5 0.2 140)');
		expect(selected.borderBottomWidth).toBe('2px');
		expect(other.borderBottomColor).not.toBe('oklch(0.5 0.2 140)');
	});

	it('colors its panels with the foreground token', async () => {
		const { tabpanel } = await setup();

		overrideToken('--ui-color-fg', 'oklch(20% 0.05 250)');

		expect(getComputedStyle(tabpanel('Mercury').element()).color).toBe('oklch(0.2 0.05 250)');
	});

	it('mutes the text of unselected tabs', async () => {
		const { tab } = await setup();
		overrideToken('--ui-color-fg', 'oklch(20% 0.05 250)');
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');

		expect(getComputedStyle(tab('Venus').element()).color).toBe('oklch(0.55 0.05 250)');
		expect(getComputedStyle(tab('Mercury').element()).color).toBe('oklch(0.2 0.05 250)');
	});

	it('marks the selected tab with the system selection colors in forced colors mode', async () => {
		await forceColors();
		const { tab } = await setup();

		const selected = systemColors('SelectedItem', 'SelectedItemText');
		const style = getComputedStyle(tab('Mercury').element());
		expect([style.backgroundColor, style.color]).toEqual(selected);
		expect(getComputedStyle(tab('Venus').element()).backgroundColor).not.toBe(selected[0]);
	});

	it('draws a focus ring in the accent color on the focused tab and panel', async () => {
		const { tab, tabpanel } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		for (const target of [tab('Mercury'), tabpanel('Mercury')]) {
			await userEvent.tab();
			await expect.element(target).toHaveFocus();
			const style = getComputedStyle(target.element());
			expect(style.outlineStyle).toBe('solid');
			expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		}
	});

	it('dims a disabled tab', async () => {
		const { tab } = await setup();

		const style = getComputedStyle(tab('Earth').element());
		expect(style.opacity).toBe('0.5');
		expect(style.cursor).toBe('not-allowed');
	});

	it('tints a tab on hover, unless disabled', async () => {
		const { tab } = await setup();
		const background = (name: string) => getComputedStyle(tab(name).element()).backgroundColor;
		const [enabledBefore, disabledBefore] = [background('Venus'), background('Earth')];

		await userEvent.hover(tab('Venus'));
		expect(background('Venus')).not.toBe(enabledBefore);

		await userEvent.hover(tab('Earth'), { force: true });
		expect(background('Earth')).toBe(disabledBefore);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		const { tab } = await setup({}, wrapper);

		expect(fontOf(tab('Venus').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { tab } = await setup();
		const padding = () => getComputedStyle(tab('Venus').element()).paddingTop;
		expect(padding()).toBe('8px');

		overrideToken('--ui-space-2', '12px');

		expect(padding()).toBe('12px');
	});
});

describe('Tabs attributes', () => {
	const root = (tablist: Setup['tablist']) => tablist.element().closest('.tabs')!;

	it('takes its name from a visible label through aria-labelledby', async () => {
		addToBody('<h2 id="planets-heading">Inner planets</h2>');
		await setup({ label: undefined, 'aria-labelledby': 'planets-heading' });

		const tablist = page.getByRole('tablist');
		await expect.element(tablist).toHaveAccessibleName('Inner planets');
		await expect.element(tablist).not.toHaveAttribute('aria-label');
	});

	it('merges a consumer class with its own and puts it and style on the root', async () => {
		const { tablist } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect([...root(tablist).classList]).toEqual(expect.arrayContaining(['tabs', 'wide']));
		expect(root(tablist).classList).not.toContain('hidden');
		expect(getComputedStyle(root(tablist)).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.inline { display: inline-block }</style>');
		const { tablist } = await setup({ class: 'inline' });

		expect(getComputedStyle(root(tablist)).display).toBe('inline-block');
	});

	it('passes other attributes to the tablist', async () => {
		const { tablist } = await setup({ id: 'planet-tabs', 'data-testid': 'planets' });

		await expect.element(tablist).toHaveAttribute('id', 'planet-tabs');
		await expect.element(tablist).toHaveAttribute('data-testid', 'planets');
	});

	it('binds ref to the tablist', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Tabs, {
			label: 'Planets',
			tabs: planets,
			panel,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('tablist', { name: 'Planets' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<TabsProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'menu' },
			// @ts-expect-error `aria-orientation` is owned.
			{ 'aria-orientation': 'vertical' },
			// @ts-expect-error `aria-label` is owned.
			{ 'aria-label': 'Other' }
		];
		const { tablist } = await setup(Object.assign({}, ...owned) as Partial<TabsProps>);

		await expect.element(tablist).toHaveAttribute('aria-orientation', 'horizontal');
	});

	it('runs a consumer onkeydown before its own', async () => {
		const onkeydown = vi.fn();
		const context = await setup({ onkeydown });
		await focusTablist(context);

		await userEvent.keyboard('{ArrowRight}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		expect(onkeydown.mock.invocationCallOrder[0]).toBeLessThan(
			context.onchange.mock.invocationCallOrder[0]
		);
	});

	it('skips its own keys when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onkeydown });
		await focusTablist(context);

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(context.tab('Mercury')).toHaveFocus();
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onfocusin = vi.fn();
		await setup({ onfocusin });

		await userEvent.tab();

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('does not submit its form when a tab is chosen', async () => {
		const { form, onsubmit } = formOnPage();
		const { tab } = await setup({}, form);

		await tab('Venus').click();
		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
	});
});
