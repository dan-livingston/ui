import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Accordion, type AccordionItem } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { controlledBy } from '../fixtures/aria.js';
import { tabTo } from '../fixtures/focus.js';
import { fontOf, fontWrapper, textSizedIconFonts } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { labelPanel, strongLabel } from '../fixtures/labelled-snippets.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { planets } from '../fixtures/planets.js';
import { capRect, labelText } from '../fixtures/rect.js';
import { scrolledPage, unscrolledPage } from '../fixtures/scroll.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { resolvedColor, resolvedHue } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

const panel = labelPanel;

const withButton = createRawSnippet((item: () => AccordionItem) => ({
	render: () => `<button type="button">${item().label} action</button>`
}));

async function setup(props: Partial<ComponentProps<typeof Accordion>> = {}, target?: HTMLElement) {
	const onchange = vi.fn();
	const result = await render(Accordion, {
		target,
		props: { items: planets, panel, onchange, ...props }
	});
	const header = (name: string) => page.getByRole('button', { name });
	const region = (name: string) => page.getByRole('region', { name });
	return { ...result, header, region, onchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

/** Asserts that exactly the panels named are expanded, and every other one collapsed. */
async function expectExpanded({ header, region }: Setup, ...names: string[]) {
	for (const { label } of planets) {
		const expanded = names.includes(label);
		await expect.element(header(label)).toHaveAttribute('aria-expanded', String(expanded));
		await expect.element(page.getByText(`${label} panel`)).toBeInTheDocument();
		if (expanded) await expect.element(region(label)).toBeVisible();
		else await expect.element(page.getByText(`${label} panel`)).not.toBeVisible();
	}
}

const activations = [
	['a click', (name: string) => page.getByRole('button', { name }).click()],
	[
		'Enter',
		async (name: string) => {
			await tabTo(page.getByRole('button', { name }));
			await userEvent.keyboard('{Enter}');
		}
	],
	[
		'Space',
		async (name: string) => {
			await tabTo(page.getByRole('button', { name }));
			await userEvent.keyboard('[Space]');
		}
	]
] as const;

const chevronOf = (button: Element) => button.querySelector('svg')!;
const rootOf = (button: Element) => button.closest('.accordion')!;

describe('Accordion', () => {
	it('renders a heading per item holding a collapsed button named by its label', async () => {
		const context = await setup();

		const headings = page.getByRole('heading', { level: 3 }).all();
		expect(headings.map((heading) => heading.element().textContent.trim())).toEqual(
			planets.map(({ label }) => label)
		);
		headings.forEach((heading, index) => {
			const button = heading.getByRole('button');
			expect(button.element().textContent.trim()).toBe(planets[index].label);
			expect([...heading.element().children]).toEqual([button.element()]);
		});
		await expect.element(context.header('Venus')).toHaveAttribute('type', 'button');
		await expectExpanded(context);
		expect(page.getByRole('region').all()).toHaveLength(0);
	});

	it('points each header at a region it names, outside the heading', async () => {
		const { header, region } = await setup({ value: ['venus'] });

		expect(controlledBy(header('Venus'))).toBe(region('Venus').element());
		await expect.element(region('Venus')).toHaveTextContent('Venus panel');
		expect(header('Venus').element().closest('h3')!.contains(region('Venus').element())).toBe(
			false
		);
	});

	it('makes panels plain, still controlled by their headers, without regions', async () => {
		const { header } = await setup({ regions: false, multiple: true, value: ['mercury', 'venus'] });

		expect(page.getByRole('region').all()).toHaveLength(0);
		const panel = controlledBy(header('Venus'))!;
		expect(panel).toBe(page.getByText('Venus panel').element().parentElement);
		expect(panel.hasAttribute('role')).toBe(false);
		expect(panel.hasAttribute('aria-labelledby')).toBe(false);
		await expect.element(page.getByText('Venus panel')).toBeVisible();
	});

	it.each(activations)(
		'expands a panel on %s and reports it, keeping focus',
		async (name, activate) => {
			const context = await setup();

			await activate('Venus');

			await expectExpanded(context, 'Venus');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['venus']);
			if (name !== 'a click') await expect.element(context.header('Venus')).toHaveFocus();
		}
	);

	it.each(activations)('collapses an expanded panel on %s and reports it', async (_, activate) => {
		const context = await setup({ value: ['venus'] });

		await activate('Venus');

		await expectExpanded(context);
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith([]);
	});

	it('collapses the expanded panel when another expands', async () => {
		const context = await setup({ value: ['mercury'] });

		await context.header('Mars').click();

		await expectExpanded(context, 'Mars');
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['mars']);
	});

	it('expands only the first item the value names unless multiple', async () => {
		const context = await setup({ value: ['mars', 'venus'] });

		await expectExpanded(context, 'Venus');
	});

	describe('multiple', () => {
		it('keeps other panels expanded when one expands, reporting them in item order', async () => {
			const context = await setup({ multiple: true, value: ['mars'] });

			await context.header('Mercury').click();

			await expectExpanded(context, 'Mercury', 'Mars');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['mercury', 'mars']);
		});

		it('collapses one panel, leaving the others expanded', async () => {
			const context = await setup({ multiple: true, value: ['mercury', 'mars'] });

			await context.header('Mars').click();

			await expectExpanded(context, 'Mercury');
			expect(context.onchange).toHaveBeenCalledExactlyOnceWith(['mercury']);
		});

		it('lets every panel collapse even when not collapsible', async () => {
			const context = await setup({ multiple: true, collapsible: false, value: ['mars'] });

			await expect.element(context.header('Mars')).not.toHaveAttribute('aria-disabled');
			await context.header('Mars').click();

			await expectExpanded(context);
		});
	});

	describe('not collapsible', () => {
		it('marks the expanded header aria-disabled and keeps its panel open', async () => {
			const context = await setup({ collapsible: false, value: ['venus'] });

			await expect.element(context.header('Venus')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(context.header('Venus')).not.toHaveAttribute('disabled');
			await expect.element(context.header('Mercury')).not.toHaveAttribute('aria-disabled');
			// Playwright won't click an aria-disabled element, though a user can.
			await context.header('Venus').click({ force: true });

			await expectExpanded(context, 'Venus');
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('moves the mark to the header of the panel that expands next', async () => {
			const context = await setup({ collapsible: false, value: ['venus'] });

			await context.header('Mars').click();

			await expectExpanded(context, 'Mars');
			await expect.element(context.header('Mars')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(context.header('Venus')).not.toHaveAttribute('aria-disabled');
		});

		it('keeps the marked header in the tab order, with a default cursor and no hover tint', async () => {
			const { header } = await setup({ collapsible: false, value: ['venus'] });
			const background = () => getComputedStyle(header('Venus').element()).backgroundColor;
			const before = background();

			await userEvent.tab();
			await userEvent.tab();
			await expect.element(header('Venus')).toHaveFocus();
			await userEvent.hover(header('Venus'));

			expect(background()).toBe(before);
			expect(getComputedStyle(header('Venus').element()).cursor).toBe('default');
		});
	});

	it('writes the expanded values back through bind:value', async () => {
		let bound: string[] = [];
		await render(Accordion, {
			items: planets,
			panel,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});

		await page.getByRole('button', { name: 'Mars' }).click();

		expect(bound).toEqual(['mars']);
	});

	it('shows a value set by the parent without reporting it', async () => {
		const context = await setup();

		await context.rerender({ value: ['mars'] });

		await expectExpanded(context, 'Mars');
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('disables a disabled item’s header, ignoring clicks', async () => {
		const context = await setup();

		await expect.element(context.header('Earth')).toBeDisabled();
		await context.header('Earth').click({ force: true });

		await expectExpanded(context);
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it.each([1, 2, 3, 4, 5, 6] as const)(
		'puts each header in a heading of level %i',
		async (level) => {
			await setup({ headingLevel: level });

			expect(page.getByRole('heading', { level }).all()).toHaveLength(planets.length);
		}
	);

	it('renders headers through the header snippet', async () => {
		const context = await setup({ header: strongLabel });

		const content = context.header('Venus').getByRole('strong');
		await expect.element(content).toHaveTextContent('Venus');
		expect(getComputedStyle(content.element()).fontWeight).toBe('700');
		await context.header('Venus').click();
		await expectExpanded(context, 'Venus');
	});

	describe('keyboard', () => {
		it.each([
			['ArrowDown', 'Mercury', 'Venus'],
			['ArrowDown', 'Venus', 'Mars'],
			['ArrowDown', 'Mars', 'Mercury'],
			['ArrowUp', 'Mercury', 'Mars'],
			['ArrowUp', 'Mars', 'Venus'],
			['Home', 'Mars', 'Mercury'],
			['End', 'Mercury', 'Mars']
		])('%s moves focus from %s to %s without expanding it', async (key, from, to) => {
			const context = await setup();
			await tabTo(context.header(from));

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.header(to)).toHaveFocus();
			await expectExpanded(context);
			expect(context.onchange).not.toHaveBeenCalled();
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const context = await setup();
			const expectUnscrolled = unscrolledPage();
			await tabTo(context.header('Mercury'));

			await userEvent.keyboard('{End}');

			await expect.element(context.header('Mars')).toHaveFocus();
			await expectUnscrolled();
		});

		it.each(['ArrowLeft', 'ArrowRight'])('leaves %s to the browser, which scrolls', async (key) => {
			const context = await setup();
			await tabTo(context.header('Mercury'));
			const position = scrolledPage();
			const before = position();

			await userEvent.keyboard(`{${key}}`);

			await expect.poll(position).not.toEqual(before);
			await expect.element(context.header('Mercury')).toHaveFocus();
		});

		it.each(['Alt', 'Control', 'Meta'])(
			'leaves arrows held with %s to the browser',
			async (key) => {
				const context = await setup();
				await tabTo(context.header('Mercury'));
				const allowed = keyDefaultAllowed();

				await userEvent.keyboard(`{${key}>}{ArrowDown}`);
				expect(allowed()).toBe(true);
				await userEvent.keyboard(`{/${key}}`);

				await expect.element(context.header('Mercury')).toHaveFocus();
			}
		);

		it('ignores the arrows inside a panel', async () => {
			const context = await setup({ panel: withButton, value: ['mercury'] });
			const action = page.getByRole('button', { name: 'Mercury action' });
			await tabTo(action);
			addToBody('<div style="block-size: 300vh"></div>');

			await userEvent.keyboard('{ArrowDown}');

			await expect.poll(() => document.scrollingElement!.scrollTop).toBeGreaterThan(0);
			await expect.element(action).toHaveFocus();
			await expect.element(context.header('Venus')).not.toHaveFocus();
		});

		it('moves past a nested accordion’s headers between its own', async () => {
			const inner = createRawSnippet(() => ({ render: () => '<div class="inner"></div>' }));
			const context = await setup({ panel: inner, value: ['mercury'] });
			const target = page.getByRole('region', { name: 'Mercury' }).element().firstElementChild;
			await render(Accordion, {
				target: target as HTMLElement,
				props: { items: [{ value: 'io', label: 'Io' }], panel }
			});
			await tabTo(context.header('Mercury'));

			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.header('Venus')).toHaveFocus();
			await userEvent.keyboard('{ArrowUp}');
			await expect.element(context.header('Mercury')).toHaveFocus();
			await userEvent.keyboard('{End}');
			await expect.element(context.header('Mars')).toHaveFocus();
		});

		it('puts every enabled header in the tab order, followed by its expanded panel', async () => {
			const { header } = await setup({ panel: withButton, value: ['venus'] });

			const order = [];
			for (let step = 0; step < 4; step++) {
				await userEvent.tab();
				order.push(document.activeElement?.textContent.trim());
			}

			expect(order).toEqual(['Mercury', 'Venus', 'Venus action', 'Mars']);
			await expect.element(header('Mars')).toHaveFocus();
		});
	});

	it('turns its chevron over when expanded', async () => {
		const { header } = await setup();
		const rotate = () => getComputedStyle(chevronOf(header('Venus').element())).rotate;
		expect(rotate()).toBe('none');

		await header('Venus').click();

		await expect.poll(rotate).toBe('180deg');
	});

	it('hides the chevron from assistive technology', async () => {
		const { header } = await setup();

		expect(chevronOf(header('Venus').element()).getAttribute('aria-hidden')).toBe('true');
		await expect.element(header('Venus')).toHaveAccessibleName('Venus');
	});

	it.each(textSizedIconFonts)(
		"in %s, centres the chevron on the label's cap height, as tall and stroked like the label",
		async (_, wrapper) => {
			const { header } = await setup({}, wrapper?.());
			const button = header('Venus').element();
			const cap = capRect(labelText(button.querySelector('.label')!));

			expectTextSizedIcon(chevronOf(button), cap);
		}
	);

	it.each([
		['ltr', (bar: DOMRect, chevron: DOMRect) => bar.right - chevron.right],
		['rtl', (bar: DOMRect, chevron: DOMRect) => chevron.left - bar.left]
	] as const)(
		"in %s, puts the chevron at the header's end and the label at its start",
		async (dir, endGap) => {
			const { container, header } = await setup();
			container.dir = dir;

			const button = header('Venus').element();
			const bar = button.getBoundingClientRect();
			const chevron = chevronOf(button).getBoundingClientRect();
			const label = button.querySelector('.label')!.getBoundingClientRect();

			expect(endGap(bar, chevron)).toBeCloseTo(12, 0);
			const labelAtStart =
				dir === 'ltr' ? label.right <= chevron.left : label.left >= chevron.right;
			expect(labelAtStart).toBe(true);
			const startGap = dir === 'ltr' ? label.left - bar.left : bar.right - label.right;
			expect(startGap).toBeCloseTo(12, 0);
		}
	);

	it.each([
		['ltr', 'Where do you ship to, and how long does delivery take?'],
		['rtl', 'إلى أين تشحنون، وكم يستغرق التوصيل عادةً؟']
	])('in %s, starts every line of a wrapping label at the start', async (dir, question) => {
		const { container, header } = await setup({ items: [{ value: 'shipping', label: question }] });
		container.dir = dir;
		container.style.inlineSize = '12rem';

		const label = header(question).element().querySelector('.label')!;
		const box = label.getBoundingClientRect();
		const range = document.createRange();
		range.selectNodeContents(label);
		const lines = [...range.getClientRects()];
		expect(lines.length).toBeGreaterThan(1);
		for (const line of lines) {
			const gap = dir === 'ltr' ? line.left - box.left : box.right - line.right;
			expect(gap).toBeCloseTo(0, 0);
		}
	});

	it('insets each panel from the start edge, in line with its header’s label', async () => {
		const { header } = await setup({ value: ['venus'] });

		const label = header('Venus').element().querySelector('.label')!.getBoundingClientRect();
		const text = page.getByText('Venus panel').element().getBoundingClientRect();
		expect(text.left).toBeCloseTo(label.left, 0);
	});

	it('fills the width of its container', async () => {
		const { container, header } = await setup();
		container.style.inlineSize = '30rem';

		expect(header('Venus').element().getBoundingClientRect().width).toBe(480);
	});

	it('divides its items with the border token', async () => {
		const { header } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');

		const items = [...rootOf(header('Venus').element()).children];
		expect(items).toHaveLength(planets.length);
		for (const item of items) {
			const style = getComputedStyle(item);
			expect(style.borderBottomColor).toBe('oklch(0.6 0.1 30)');
			expect(style.borderBottomWidth).toBe('1px');
		}
	});

	it('draws a focus ring in the accent color for keyboard focus', async () => {
		const { header } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await userEvent.tab();

		await expect.element(header('Mercury')).toHaveFocus();
		const style = getComputedStyle(header('Mercury').element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		expect(style.outlineOffset).toBe('-2px');
	});

	it('tints a header with the accent on hover, unless disabled', async () => {
		const { header } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		const background = (name: string) => getComputedStyle(header(name).element()).backgroundColor;
		const [enabledBefore, disabledBefore] = [background('Venus'), background('Earth')];
		expect(enabledBefore).toBe('rgba(0, 0, 0, 0)');

		await userEvent.hover(header('Venus'));
		expect(background('Venus')).toBe(
			resolvedColor('color-mix(in oklch, oklch(50% 0.2 140) 10%, var(--ui-color-bg))')
		);
		expect(resolvedHue(background('Venus'))).toBeCloseTo(140, -1);

		await userEvent.hover(header('Earth'), { force: true });
		expect(background('Earth')).toBe(disabledBefore);
	});

	it('dims a disabled header', async () => {
		const { header } = await setup();

		const style = getComputedStyle(header('Earth').element());
		expect(style.opacity).toBe('0.5');
		expect(style.cursor).toBe('not-allowed');
	});

	it('takes the surrounding font in its headings and shows a pointer cursor', async () => {
		const wrapper = fontWrapper();
		const { header } = await setup({}, wrapper);

		const heading = header('Venus').element().closest('h3')!;
		expect(fontOf(heading)).toEqual(fontOf(wrapper));
		expect(getComputedStyle(heading).fontWeight).toBe(getComputedStyle(wrapper).fontWeight);
		expect(getComputedStyle(heading).marginTop).toBe('0px');
		expect(fontOf(header('Venus').element())).toEqual(fontOf(wrapper));
		expect(getComputedStyle(header('Venus').element()).cursor).toBe('pointer');
	});

	it('colors its headers and panels with the foreground token', async () => {
		const { header } = await setup({ value: ['venus'] });

		overrideToken('--ui-color-fg', 'oklch(30% 0.1 140)');

		expect(getComputedStyle(header('Venus').element()).color).toBe('oklch(0.3 0.1 140)');
		expect(getComputedStyle(page.getByText('Venus panel').element()).color).toBe(
			'oklch(0.3 0.1 140)'
		);
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { header } = await setup();
		const padding = () => getComputedStyle(header('Venus').element()).paddingTop;
		expect(padding()).toBe('12px');

		overrideToken('--ui-space-3', '20px');

		expect(padding()).toBe('20px');
	});
});

describe('Accordion attributes', () => {
	it('merges a consumer class with its own and puts it and style on the root', async () => {
		const { header } = await setup({ class: ['faq', { hidden: false }], style: 'width: 30rem' });
		const root = rootOf(header('Venus').element());

		expect([...root.classList]).toEqual(expect.arrayContaining(['accordion', 'faq']));
		expect(root.classList).not.toContain('hidden');
		expect(getComputedStyle(root).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.faq { color: oklch(50% 0.2 140) }</style>');
		const { header } = await setup({ class: 'faq' });

		expect(getComputedStyle(header('Venus').element()).color).toBe('oklch(0.5 0.2 140)');
	});

	it('passes other attributes to the root', async () => {
		const { header } = await setup({ id: 'planets', 'data-testid': 'planets' });
		const root = rootOf(header('Venus').element());

		expect(root.id).toBe('planets');
		expect(root.getAttribute('data-testid')).toBe('planets');
	});

	it('binds ref to the root', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Accordion, {
			items: planets,
			panel,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(rootOf(page.getByRole('button', { name: 'Venus' }).element()));
	});

	it('runs a consumer onkeydown before its own', async () => {
		let focusedDuringConsumer: Element | null = null;
		const onkeydown = vi.fn(() => {
			focusedDuringConsumer = document.activeElement;
		});
		const { header } = await setup({ onkeydown });
		await tabTo(header('Mercury'));

		await userEvent.keyboard('{ArrowDown}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		expect(focusedDuringConsumer).toBe(header('Mercury').element());
		await expect.element(header('Venus')).toHaveFocus();
	});

	it('skips its own keys when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const { header } = await setup({ onkeydown });
		await tabTo(header('Mercury'));

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(header('Mercury')).toHaveFocus();
	});

	it('passes through handlers it does not use', async () => {
		const onfocusin = vi.fn();
		await setup({ onfocusin });

		await userEvent.tab();

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('toggles without submitting its form', async () => {
		const { form, onsubmit } = formOnPage();
		const context = await setup({}, form);

		await context.header('Venus').click();
		await userEvent.keyboard('{Enter}');

		await expectExpanded(context);
		expect(onsubmit).not.toHaveBeenCalled();
	});
});
