import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { RadioGroup, type RadioGroupOption, type RadioGroupProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab, tabTo } from '../fixtures/focus.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	expectInvalidPrevented,
	formEntries,
	formOnPage,
	hiddenConstraint,
	requiredMessage
} from '../fixtures/form.js';
import { describedFruits, fruits } from '../fixtures/fruits.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { strongLabel } from '../fixtures/labelled-snippets.js';
import { rect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';
import { frames } from '../fixtures/wait.js';
import { expectAccentFocusRing, overrideAccent } from '../fixtures/accent.js';

async function setup(props: Partial<ComponentProps<typeof RadioGroup>> = {}) {
	const onchange = vi.fn();
	const result = await render(RadioGroup, { label: 'Fruit', options: fruits, onchange, ...props });
	const group = page.getByRole('radiogroup', { name: 'Fruit' });
	return { ...result, group, onchange };
}

/** A radio group with focus on its tab stop, reached by Tab as a keyboard user would. */
async function setupFocused(
	props: Partial<ComponentProps<typeof RadioGroup>> = {},
	focused = 'Apple'
) {
	const result = await setup(props);
	await focusByTab(radio(focused));
	return result;
}

const radio = (name: string) => page.getByRole('radio', { name, exact: true });

/** The names of the checked radios. */
const checkedNames = () =>
	page
		.getByRole('radio', { checked: true })
		.all()
		.map((each) => each.element().textContent.trim());

const dot = (name: string) => radio(name).element().querySelector('svg')!;
const circle = (name: string) => radio(name).element().querySelector('.circle')!;

describe('RadioGroup', () => {
	it('shows its options as radios in a group named by its label, marking the checked one', async () => {
		const { group } = await setup({ value: 'apricot' });

		await expect.element(group).toBeVisible();
		await expect.element(radio('Apricot')).toHaveAttribute('aria-checked', 'true');
		await expect.element(radio('Apple')).toHaveAttribute('aria-checked', 'false');
		expect([...group.element().querySelectorAll('[aria-checked="true"]')]).toEqual([
			radio('Apricot').element()
		]);
		expect(group.getByRole('radio').all()).toHaveLength(fruits.length);
	});

	it('checks nothing when its value names no option', async () => {
		await setup({ value: 'cherry' });

		expect(checkedNames()).toEqual([]);
	});

	it('marks disabled radios', async () => {
		await setup();

		await expect.element(radio('Banana')).toHaveAttribute('aria-disabled', 'true');
		await expect.element(radio('Apple')).not.toHaveAttribute('aria-disabled');
	});

	it('shows a dot in the checked radio only, hidden from assistive technology', async () => {
		await setup({ value: 'apricot' });
		const dotShown = (name: string) => getComputedStyle(dot(name)).visibility === 'visible';

		expect(['Apple', 'Apricot', 'Blueberry'].map(dotShown)).toEqual([false, true, false]);
		expect(circle('Apricot')).toHaveAttribute('aria-hidden', 'true');
	});

	it('shows a value set by the parent', async () => {
		const { rerender } = await setup({ value: 'apple' });

		await rerender({ value: 'blueberry' });

		expect(checkedNames()).toEqual(['Blueberry']);
	});

	it('writes the checked value back through bind:value', async () => {
		let value: string | undefined = 'apple';
		await render(RadioGroup, {
			label: 'Fruit',
			options: fruits,
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await radio('Blueberry').click();

		expect(value).toBe('blueberry');
	});

	it('renders options with the option snippet, keeping their circle', async () => {
		const optionSnippet = createRawSnippet((item: () => RadioGroupOption) => ({
			render: () => `<strong>${item().label}!</strong>`
		}));
		await setup({ option: optionSnippet, value: 'apple' });

		await expect.element(radio('Apple!')).toContainHTML('<strong>Apple!</strong>');
		expect(getComputedStyle(dot('Apple!')).visibility).toBe('visible');
	});

	it('describes a radio by its option’s description, outside its name', async () => {
		const options = describedFruits;
		await setup({ options });

		await expect.element(radio('Apricot')).toHaveAccessibleDescription('Dried or fresh.');
		await expect.element(radio('Apple')).not.toHaveAttribute('aria-describedby');
		await expect.element(page.getByText('Dried or fresh.')).toBeVisible();
	});

	it('lays its radios out in a column by default', async () => {
		const { group } = await setup();

		await expect.element(group).toHaveAttribute('aria-orientation', 'vertical');
		expect(rect(radio('Apricot').element()).top).toBeGreaterThan(
			rect(radio('Apple').element()).bottom - 1
		);
	});

	it('keeps each radio of a column as wide as its option, at the start of a wide group', async () => {
		const { group } = await setup({ style: 'inline-size: 40rem' });

		const box = rect(group.element());
		const apple = rect(radio('Apple').element());
		expect(apple.width).toBeLessThan(box.width / 2);
		expect(apple.left).toBeCloseTo(box.left, 0);
	});

	it('keeps each radio of a column at the start of a wide group in right-to-left text', async () => {
		rightToLeftPage();
		const { group } = await setup({ style: 'inline-size: 40rem' });

		const box = rect(group.element());
		const apple = rect(radio('Apple').element());
		expect(apple.width).toBeLessThan(box.width / 2);
		expect(apple.right).toBeCloseTo(box.right, 0);
	});

	it('lays its radios out in a row with a horizontal orientation', async () => {
		const { group } = await setup({ orientation: 'horizontal' });

		await expect.element(group).toHaveAttribute('aria-orientation', 'horizontal');
		const apple = rect(radio('Apple').element());
		const apricot = rect(radio('Apricot').element());
		expect(apricot.top).toBe(apple.top);
		expect(apricot.left).toBeGreaterThan(apple.right);
	});

	it('wraps a horizontal group onto more rows when its radios don’t fit', async () => {
		await setup({ orientation: 'horizontal', style: 'inline-size: 8rem' });

		const apple = rect(radio('Apple').element());
		const blueberry = rect(radio('Blueberry').element());
		expect(blueberry.top).toBeGreaterThan(apple.bottom - 1);
		expect(rect(page.getByRole('radiogroup').element()).right).toBeLessThanOrEqual(
			rect(radio('Apple').element().closest('.radio-group')!).right + 1
		);
	});

	describe('focus', () => {
		it('is one tab stop, at the checked radio, whichever way Tab comes in', async () => {
			await setup({ value: 'blueberry' });
			addToBody('<button type="button">After</button>');
			await focusByTab(radio('Blueberry'));

			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			await userEvent.tab({ shift: true });
			await expect.element(radio('Blueberry')).toHaveFocus();
		});

		it.each([
			['nothing is checked', undefined],
			['only a disabled radio is checked', 'banana']
		])(
			'is one tab stop at the first enabled radio, from either side, when %s',
			async (_, value) => {
				const options = [{ value: 'cherry', label: 'Cherry', disabled: true }, ...fruits];
				await setup({ options, value });
				addToBody('<button type="button">After</button>');
				await focusByTab(radio('Apple'));

				await userEvent.tab();
				await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
				await userEvent.tab({ shift: true });
				await expect.element(radio('Apple')).toHaveFocus();
			}
		);

		it('takes no tab stop when every radio is disabled', async () => {
			const options = fruits.map((fruit) => ({ ...fruit, disabled: true }));
			await setup({ options });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			for (const each of page.getByRole('radio').all()) {
				await expect.element(each).not.toHaveAttribute('tabindex');
			}
		});

		it('keeps disabled radios out of focus', async () => {
			await setup();

			await expect.element(radio('Banana')).not.toHaveAttribute('tabindex');
			await expect.element(radio('Apricot')).toHaveAttribute('tabindex', '-1');
		});

		it('draws a focus ring in the accent color around the focused radio', async () => {
			overrideAccent();
			await setupFocused();

			expectAccentFocusRing(radio('Apple').element());
		});
	});

	describe('keyboard', () => {
		it.each(['ArrowDown', 'ArrowRight'])(
			'moves focus to the next radio with %s, checking it, skipping disabled ones and wrapping',
			async (key) => {
				const { onchange } = await setupFocused({ value: 'apple' });

				for (const name of ['Apricot', 'Blueberry', 'Apple']) {
					await userEvent.keyboard(`{${key}}`);
					await expect.element(radio(name)).toHaveFocus();
					expect(checkedNames()).toEqual([name]);
				}
				expect(onchange.mock.calls).toEqual([['apricot'], ['blueberry'], ['apple']]);
			}
		);

		it.each(['ArrowUp', 'ArrowLeft'])(
			'moves focus to the previous radio with %s, checking it, skipping disabled ones and wrapping',
			async (key) => {
				const { onchange } = await setupFocused({ value: 'apple' });

				for (const name of ['Blueberry', 'Apricot', 'Apple']) {
					await userEvent.keyboard(`{${key}}`);
					await expect.element(radio(name)).toHaveFocus();
					expect(checkedNames()).toEqual([name]);
				}
				expect(onchange.mock.calls).toEqual([['blueberry'], ['apricot'], ['apple']]);
			}
		);

		it('moves with the arrow pointing toward the end of the line in right-to-left text', async () => {
			rightToLeftPage();
			await setupFocused({ value: 'apple', orientation: 'horizontal' });

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(radio('Apricot')).toHaveFocus();
			await userEvent.keyboard('{ArrowRight}');
			await expect.element(radio('Apple')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(radio('Apricot')).toHaveFocus();
			expect(checkedNames()).toEqual(['Apricot']);
		});

		it('moves with the arrow pointing toward the end of the line in a right-to-left subtree', async () => {
			const target = addToBody('<div dir="rtl"></div>') as HTMLElement;
			await render(RadioGroup, {
				target,
				props: { label: 'Fruit', options: fruits, value: 'apple' }
			});
			await focusByTab(radio('Apple'));

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(radio('Apricot')).toHaveFocus();
			expect(checkedNames()).toEqual(['Apricot']);
		});

		it('checks the focused radio with Space when none is checked', async () => {
			const { onchange } = await setupFocused();
			expect(checkedNames()).toEqual([]);

			await userEvent.keyboard('[Space]');

			expect(checkedNames()).toEqual(['Apple']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith('apple');
		});

		it('keeps a checked radio checked on Space, without calling onchange', async () => {
			const { onchange } = await setupFocused({ value: 'apple' });

			await userEvent.keyboard('[Space]');

			expect(checkedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('checks the focused radio with Space after a parent unchecks it', async () => {
			const { onchange, rerender } = await setupFocused({ value: 'apricot' }, 'Apricot');
			await rerender({ value: undefined });

			await userEvent.keyboard('[Space]');

			expect(checkedNames()).toEqual(['Apricot']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
		});

		it('leaves Space on focusable content of an option snippet to that content', async () => {
			const optionSnippet = createRawSnippet((item: () => RadioGroupOption) => ({
				render: () => `<span>${item().label} <a href="#info">info</a></span>`
			}));
			const { onchange } = await setupFocused({ option: optionSnippet }, 'Apple info');
			// A link stays in the tab order, inside the radio that's the tab stop.
			await userEvent.tab();
			await expect.element(radio('Apple info').getByRole('link', { name: 'info' })).toHaveFocus();
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('[Space]');

			expect(allowed()).toBe(true);
			expect(checkedNames()).toEqual([]);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('keeps the page from scrolling on the arrows', async () => {
			// Placed to stay on screen once the page scrolls, so focusing a radio leaves it be.
			const target = addToBody('<div style="padding: 300px"></div>') as HTMLElement;
			await render(RadioGroup, { target, props: { label: 'Fruit', options: fruits } });
			const position = scrolledPage();
			await focusByTab(radio('Apple'));
			const before = position();

			// One at a time, so opposite scrolls can't cancel out, each given time to happen.
			for (const key of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) {
				await userEvent.keyboard(`{${key}}`);
				await frames();
				expect(position()).toEqual(before);
			}
		});

		it('keeps the page from scrolling on Space', async () => {
			await setupFocused();
			const position = scrolledPage();
			const before = position();

			await userEvent.keyboard('[Space]');
			await frames();

			expect(position()).toEqual(before);
			expect(checkedNames()).toEqual(['Apple']);
		});

		it.each(['Home', 'End'])('leaves %s to the browser, which scrolls', async (key) => {
			const { onchange } = await setupFocused({ value: 'apple' });
			const position = scrolledPage();
			const before = position();

			await userEvent.keyboard(`{${key}}`);

			await expect.poll(position).not.toEqual(before);
			await expect.element(radio('Apple')).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		// Enter has no default here, and the modified arrows scroll in some engines only, or go back,
		// so the test checks the default rather than what the browser does.
		it.each([
			['Enter', '{Enter}'],
			['Alt+ArrowDown', '{Alt>}{ArrowDown}{/Alt}'],
			['Control+ArrowDown', '{Control>}{ArrowDown}{/Control}'],
			['Meta+ArrowDown', '{Meta>}{ArrowDown}{/Meta}']
		])('leaves %s to the browser', async (_, keys) => {
			const { onchange } = await setupFocused({ value: 'apple' });
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(keys);

			expect(allowed()).toBe(true);
			await expect.element(radio('Apple')).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('pointer', () => {
		it('checks a clicked radio, which takes focus and the tab stop', async () => {
			const { onchange } = await setup({ value: 'apple' });
			addToBody('<button type="button">After</button>');

			await radio('Blueberry').click();

			expect(checkedNames()).toEqual(['Blueberry']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith('blueberry');
			await expect.element(radio('Blueberry')).toHaveAttribute('tabindex', '0');
			await expect.element(radio('Apple')).toHaveAttribute('tabindex', '-1');
		});

		it('does not call onchange when the checked radio is clicked', async () => {
			const { onchange } = await setup({ value: 'apple' });

			await radio('Apple').click();

			expect(checkedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('checks a radio whose option snippet content is clicked', async () => {
			await setup({ option: strongLabel });

			await userEvent.click(page.getByText('Apricot'));

			expect(checkedNames()).toEqual(['Apricot']);
		});
	});

	describe('disabled', () => {
		it('takes no tab stop and tells assistive technology, on the group and each radio', async () => {
			const { group } = await setup({ disabled: true, value: 'apple' });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(group).toHaveAttribute('aria-disabled', 'true');
			for (const each of page.getByRole('radio').all()) {
				await expect.element(each).toHaveAttribute('aria-disabled', 'true');
				await expect.element(each).not.toHaveAttribute('tabindex');
			}
		});

		it('ignores clicks on its radios', async () => {
			const { onchange } = await setup({ disabled: true, value: 'apple' });

			// Playwright waits for a disabled radio to be enabled before clicking.
			await radio('Blueberry').click({ force: true });

			expect(checkedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('ignores clicks on a disabled radio', async () => {
			const { onchange } = await setup();

			// Playwright waits for a disabled radio to be enabled before clicking.
			await radio('Banana').click({ force: true });

			expect(checkedNames()).toEqual([]);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves keys that reach it to the browser, as one disabled while focused', async () => {
			const { onchange, rerender } = await setupFocused({ value: 'apple' });
			await rerender({ disabled: true });
			const allowed = keyDefaultAllowed();

			// Whether an element that loses its tabindex keeps focus differs between engines.
			for (const key of ['ArrowDown', ' ']) {
				radio('Apple')
					.element()
					.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
				expect(allowed()).toBe(true);
			}

			expect(checkedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('fades out its radios, as it does disabled radios of an enabled group', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			const { group } = await setup({ disabled: true });
			await render(RadioGroup, { label: 'Dessert', options: fruits });
			const dessert = page.getByRole('radiogroup', { name: 'Dessert' });
			const opacity = (within: typeof group, name: string) =>
				getComputedStyle(within.getByRole('radio', { name }).element()).opacity;

			expect(opacity(group, 'Apple')).toBe('0.3');
			expect(getComputedStyle(group.element()).opacity).toBe('1');
			expect(opacity(dessert, 'Banana')).toBe('0.3');
			expect(opacity(dessert, 'Apple')).toBe('1');
		});
	});

	describe('styles', () => {
		it('draws the checked radio’s circle and dot in --ui-color-accent', async () => {
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await setup({ value: 'apple' });

			expect(getComputedStyle(circle('Apple')).borderTopColor).toBe('oklch(0.5 0.2 140)');
			expect(getComputedStyle(dot('Apple')).fill).toBe('oklch(0.5 0.2 140)');
			expect(getComputedStyle(circle('Apricot')).borderTopColor).not.toBe('oklch(0.5 0.2 140)');
		});

		it('draws every circle with --ui-color-danger given an error', async () => {
			await setup({ value: 'apple', error: 'Choose a fruit.' });
			const border = () => getComputedStyle(circle('Apple')).borderTopColor;
			expect(border()).toBe('oklch(0.52 0.2 27)');
			expect(getComputedStyle(circle('Apricot')).borderTopColor).toBe('oklch(0.52 0.2 27)');

			overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');

			expect(border()).toBe('oklch(0.5 0.2 140)');
		});

		it('takes the dark token values in a dark color-scheme subtree', async () => {
			const { container } = await setup({ error: 'Choose a fruit.' });

			container.style.colorScheme = 'dark';

			expect(getComputedStyle(circle('Apple')).borderTopColor).toBe('oklch(0.72 0.16 27)');
		});

		it('sizes its circles with --ui-icon-size', async () => {
			await setup();
			overrideToken('--ui-icon-size', '2rem');

			expect(rect(circle('Apple')).width).toBe(32);
			expect(rect(circle('Apple')).height).toBe(32);
		});

		it('keeps the dot on the checked radio only, and every circle’s border, in forced colors mode', async () => {
			await forceColors();
			await setup({ value: 'apple' });

			expect(getComputedStyle(dot('Apple')).visibility).toBe('visible');
			expect(getComputedStyle(dot('Apricot')).visibility).toBe('hidden');
			for (const name of ['Apple', 'Apricot']) {
				expect(getComputedStyle(circle(name)).borderTopStyle).toBe('solid');
				expect(getComputedStyle(circle(name)).borderTopWidth).toBe('1px');
			}
		});

		// WebKit's emulation switches the media query without forcing author colors: Safari has no
		// forced colors mode.
		it.skipIf(server.browser === 'webkit')(
			'draws the dot and circles in the forced text color in forced colors mode',
			async () => {
				await forceColors();
				await setup({ value: 'apple' });

				const [text] = systemColors('CanvasText');
				expect(getComputedStyle(dot('Apple')).fill).toBe(text);
				expect(getComputedStyle(circle('Apple')).borderTopColor).toBe(text);
			}
		);

		it('lines an option’s description up under its label', async () => {
			await setup({ options: describedFruits });

			const label = rect(radio('Apricot').element().querySelector('.content')!);
			const description = rect(page.getByText('Dried or fresh.').element());
			expect(description.left).toBeCloseTo(label.left, 0);
			expect(description.top).toBeGreaterThanOrEqual(label.bottom - 1);
		});

		it('puts the circle at the start of the line, and indents descriptions from it, in right-to-left text', async () => {
			rightToLeftPage();
			await setup({ options: describedFruits });

			const apricot = rect(radio('Apricot').element());
			const ring = rect(circle('Apricot'));
			const text = rect(radio('Apricot').element().querySelector('.content')!);
			expect(ring.left).toBeGreaterThan(text.left);
			expect(apricot.right - ring.right).toBeLessThan(1);
			expect(rect(page.getByText('Dried or fresh.').element()).right).toBeCloseTo(text.right, 0);
		});

		it('centres the circle on the first line of a label that wraps', async () => {
			const label = 'A label long enough to wrap onto several lines';
			await setup({ options: [{ value: 'long', label }], style: 'inline-size: 8rem' });

			const range = document.createRange();
			range.selectNodeContents(radio(label).element().querySelector('.content')!);
			const lines = [...range.getClientRects()];
			const ring = rect(circle(label));
			expect(new Set(lines.map((line) => Math.round(line.top))).size).toBeGreaterThan(1);
			const lineCentre = (lines[0].top + lines[0].bottom) / 2;
			expect(Math.abs((ring.top + ring.bottom) / 2 - lineCentre)).toBeLessThan(1);
		});
	});
});

describe('RadioGroup attributes', () => {
	const group = () => page.getByRole('radiogroup', { name: 'Fruit' }).element();
	const root = () => group().closest('.radio-group');
	const inputs = () => [...root()!.querySelectorAll('input')];

	it('puts class and style on the root, alongside its own class', async () => {
		await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toContainElement(group());
		expect(root()).toHaveClass('radio-group', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()!).width).toBe('480px');
		expect(group()).not.toHaveClass('wide');
		expect(group()).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()!).display).toBe('block');
	});

	it('passes other attributes to the group only', async () => {
		await setup({ name: 'fruit', required: true, 'data-testid': 'fruit', title: 'Pick fruit' });

		expect(group()).toHaveAttribute('data-testid', 'fruit');
		expect(group()).toHaveAttribute('title', 'Pick fruit');
		expect(root()).not.toHaveAttribute('data-testid');
		for (const input of inputs()) expect(input).not.toHaveAttribute('data-testid');
		for (const each of page.getByRole('radio').all()) {
			expect(each.element()).not.toHaveAttribute('data-testid');
		}
	});

	it('binds ref to the group', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(RadioGroup, {
			label: 'Fruit',
			options: fruits,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(group());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<RadioGroupProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'list' },
			// @ts-expect-error `aria-orientation` is owned.
			{ 'aria-orientation': 'horizontal' },
			// @ts-expect-error `aria-disabled` is owned.
			{ 'aria-disabled': 'true' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' },
			// @ts-expect-error `aria-required` is owned.
			{ 'aria-required': 'true' }
		];
		await setup(Object.assign({}, ...owned) as Partial<RadioGroupProps>);

		expect(group()).toHaveAttribute('role', 'radiogroup');
		expect(group()).toHaveAttribute('aria-orientation', 'vertical');
		for (const name of ['aria-disabled', 'aria-invalid', 'aria-required']) {
			expect(group()).not.toHaveAttribute(name);
		}
	});

	it('uses a consumer id for the group, keeping its label', async () => {
		await setup({ id: 'favourite-fruit' });

		expect(group()).toHaveAttribute('id', 'favourite-fruit');
	});

	it('adds a consumer aria-labelledby after its label', async () => {
		addToBody('<span id="season">in season</span>');
		await setup({ 'aria-labelledby': 'season' });

		await expect
			.element(page.getByRole('radiogroup', { name: 'Fruit in season' }))
			.toBeInTheDocument();
	});

	it('runs a consumer onkeydown alongside its own', async () => {
		const onkeydown = vi.fn();
		await setupFocused({ onkeydown });

		await userEvent.keyboard('{ArrowDown}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ key: 'ArrowDown' })
		);
		await expect.element(radio('Apricot')).toHaveFocus();
	});

	it('skips its own key handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			event.preventDefault();
		});
		const { onchange } = await setupFocused({ onkeydown });

		await userEvent.keyboard('{ArrowDown}[Space]');

		await expect.element(radio('Apple')).toHaveFocus();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onclick = vi.fn();
		await setup({ onclick });

		await radio('Apricot').click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(checkedNames()).toEqual(['Apricot']);
	});
});

describe('RadioGroup in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof RadioGroup>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(RadioGroup, {
			target: form,
			props: { label: 'Fruit', options: fruits, name: 'fruit', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const group = page.getByRole('radiogroup', { name: 'Fruit' });
		const entries = () => formEntries(form);
		return { form, group, onchange, onsubmit, entries, reset: clickReset, unmount };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Pick one.', error: 'Choose a fruit.' },
			'Pick one. Choose a fruit.',
			true
		],
		['description only', { description: 'Pick one.' }, 'Pick one.', false],
		['error only', { error: 'Choose a fruit.' }, 'Choose a fruit.', true]
	])(
		'links the %s to each radio, marking the group invalid',
		async (_, props, description, invalid) => {
			const { group } = await setupInForm(props);

			for (const name of ['Apple', 'Banana']) {
				await expectFieldMessages(radio(name), props, description, invalid, group);
			}
			await expect.element(group).not.toHaveAttribute('aria-describedby');
		}
	);

	it('describes a radio by its option’s description first, then the field’s', async () => {
		await setupInForm({
			options: describedFruits,
			description: 'Pick one.',
			error: 'Choose a fruit.'
		});

		await expect
			.element(radio('Apricot'))
			.toHaveAccessibleDescription('Dried or fresh. Pick one. Choose a fruit.');
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="season">In season only.</p>');

		const { group } = await setupInForm({
			description: 'Pick one.',
			error: 'Choose a fruit.',
			'aria-describedby': 'season'
		});

		await expect
			.element(radio('Apple'))
			.toHaveAccessibleDescription('Pick one. Choose a fruit. In season only.');
		await expect.element(group).not.toHaveAttribute('aria-describedby');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { group } = await setupInForm();

		await expect.element(radio('Apple')).not.toHaveAttribute('aria-describedby');
		await expect.element(group).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, group and error in that order', async () => {
		const { group } = await setupInForm({ description: 'Pick one.', error: 'Choose a fruit.' });

		expectInDocumentOrder(
			page.getByText('Fruit', { exact: true }),
			page.getByText('Pick one.'),
			group,
			page.getByText('Choose a fruit.')
		);
	});

	it('submits the checked value, not its label, under its name', async () => {
		const { entries } = await setupInForm({ value: 'apricot' });

		expect(entries()).toEqual([['fruit', 'apricot']]);
	});

	it('submits the newly checked value', async () => {
		const { entries } = await setupInForm({ value: 'apple' });

		await radio('Blueberry').click();

		await expect.poll(entries).toEqual([['fruit', 'blueberry']]);
	});

	it.each([
		['nothing is checked', undefined],
		['its value names no option', 'cherry']
	])('submits nothing, as a native radio group does, when %s', async (_, value) => {
		const { entries } = await setupInForm({ value });

		expect(entries()).toEqual([]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 'apple', disabled: true, required: true });

		expect(entries()).toEqual([]);
	});

	it('blocks submission while required and nothing is checked, and tells assistive technology', async () => {
		const { form, group } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		await expect.element(group).toHaveAttribute('aria-required', 'true');

		await radio('Apricot').click();

		await expect.poll(() => form.checkValidity()).toBe(true);
	});

	it('blocks submission while required and its value names no option', async () => {
		const { form } = await setupInForm({ required: true, value: 'cherry' });

		expect(form.checkValidity()).toBe(false);
	});

	it('is not required by default', async () => {
		const { form, group } = await setupInForm();

		expect(form.checkValidity()).toBe(true);
		await expect.element(group).not.toHaveAttribute('aria-required');
	});

	it('does not block submission when disabled, even if required', async () => {
		const { form } = await setupInForm({ required: true, disabled: true });

		expect(form.checkValidity()).toBe(true);
	});

	it('focuses the first enabled radio when a submit finds nothing checked', async () => {
		const options = [{ value: 'cherry', label: 'Cherry', disabled: true }, ...fruits];
		await setupInForm({ required: true, options });

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(radio('Apple')).toHaveFocus();
	});

	it('focuses its tab stop and shows the browser’s message when a submit finds nothing checked', async () => {
		const { group, onsubmit } = await setupInForm({ required: true, description: 'Pick one.' });
		const message = requiredMessage();

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(radio('Apple')).toHaveFocus();
		await expect.element(page.getByText(message)).toBeInTheDocument();
		await expect.element(radio('Apple')).toHaveAccessibleDescription(`Pick one. ${message}`);
		await expect.element(group).toHaveAttribute('aria-invalid', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('clears the browser’s message once a radio is checked', async () => {
		const { form, group } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(group).toHaveAttribute('aria-invalid', 'true');

		await radio('Apple').click();

		await expect.element(group).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByText(requiredMessage())).not.toBeInTheDocument();
	});

	it('clears the browser’s message on reset', async () => {
		const { form, group, reset } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(group).toHaveAttribute('aria-invalid', 'true');

		await reset();

		await expect.element(group).not.toHaveAttribute('aria-invalid');
	});

	// The browser's own message would point at the hidden input; no test can see the bubble itself.
	it('cancels the browser’s own message for the hidden constraint', async () => {
		const { form } = await setupInForm({ required: true });

		await expectInvalidPrevented(form);
	});

	it('shows its error in place of the browser’s message', async () => {
		const { form, group } = await setupInForm({ required: true, error: 'Choose a fruit.' });

		form.checkValidity();

		await expect.element(radio('Apple')).toHaveAccessibleDescription('Choose a fruit.');
		await expect.element(group).toHaveAttribute('aria-invalid', 'true');
	});

	it('leaves focus to an earlier invalid field when a submit is blocked', async () => {
		const { form, group } = await setupInForm({ required: true });
		const earlier = document.createElement('input');
		earlier.required = true;
		earlier.setAttribute('aria-label', 'Name');
		form.prepend(earlier);

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveFocus();
		await expect.element(group).toHaveAttribute('aria-invalid', 'true');
		// Firefox would leave the input's message up once the form is gone, eating later clicks.
		earlier.blur();
	});

	it('passes focus a script gives the required constraint on to its tab stop', async () => {
		const { group } = await setupInForm({ required: true });
		const constraint = hiddenConstraint(group);

		// No user action reaches the hidden constraint; a script, such as a form library focusing the
		// first invalid field, can.
		constraint.focus();

		await expect.element(radio('Apple')).toHaveFocus();
	});

	it('passes focus on to the first enabled radio when the first is disabled', async () => {
		const options = [{ value: 'cherry', label: 'Cherry', disabled: true }, ...fruits];
		const { group } = await setupInForm({ required: true, options });
		const constraint = hiddenConstraint(group);

		// No user action reaches the hidden constraint; a script can.
		constraint.focus();

		await expect.element(radio('Apple')).toHaveFocus();
	});

	it('keeps the required constraint, which lies over the group, out of sight', async () => {
		const { group } = await setupInForm({ required: true });
		const constraint = hiddenConstraint(group);

		expect(getComputedStyle(constraint).opacity).toBe('0');
	});

	it('keeps the required constraint out of the accessibility tree and the tab order', async () => {
		await setupInForm({ required: true });
		await focusByTab(radio('Apple'));

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'Reset' })).toHaveFocus();
		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: 'apple', error: 'Choose another fruit.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { onchange, entries, reset } = await setupInForm({ value: 'apple' });
		await radio('Blueberry').click();
		onchange.mockClear();

		await reset();

		await expect.poll(entries).toEqual([['fruit', 'apple']]);
		expect(checkedNames()).toEqual(['Apple']);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apple');
	});

	it('unchecks every radio on reset when none was checked at first, and reports it', async () => {
		const { onchange, entries, reset } = await setupInForm();
		await radio('Blueberry').click();
		onchange.mockClear();

		await reset();

		await expect.poll(entries).toEqual([]);
		expect(checkedNames()).toEqual([]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it.each([
		['with nothing changed', undefined, true],
		['back to nothing checked', 'Apricot', false]
	])('keeps the required constraint in step after a reset %s', async (_, pick, valid) => {
		const { form, reset } = await setupInForm({
			required: true,
			value: pick ? undefined : 'apple'
		});
		if (pick) await radio(pick).click();

		await reset();
		await afterReset();

		expect(form.checkValidity()).toBe(valid);
	});

	it.each([
		['a checked radio', 'apple', ['Apple']],
		['a value that names no option', 'cherry', []]
	])(
		'leaves the value and onchange alone on a reset with nothing changed, from %s',
		async (_, value, checked) => {
			const { onchange, reset } = await setupInForm({ value });

			await reset();
			await afterReset();

			expect(checkedNames()).toEqual(checked);
			expect(onchange).not.toHaveBeenCalled();
		}
	);

	it('unchecks every radio on reset when the initial value named no option, and reports it', async () => {
		const { onchange, entries, reset } = await setupInForm({ value: 'cherry' });
		await radio('Blueberry').click();
		onchange.mockClear();

		await reset();

		await expect.poll(entries).toEqual([]);
		expect(checkedNames()).toEqual([]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, group, onchange, reset, unmount } = await setupInForm({ value: 'apple' });
		await radio('Blueberry').click();
		onchange.mockClear();
		const control = group.element().parentElement!;
		await unmount();
		form.append(control);

		await reset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, onchange, reset } = await setupInForm({ value: 'apple' });
		await radio('Blueberry').click();
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await reset();
		await afterReset();

		expect(checkedNames()).toEqual(['Blueberry']);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits the form on Enter, as from a native radio', async () => {
		const { onsubmit } = await setupInForm({ value: 'apple' });
		await focusByTab(radio('Apple'));

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('blocks the submit Enter starts while required and empty, as a submit button would', async () => {
		const { onsubmit } = await setupInForm({ required: true });
		await focusByTab(radio('Apple'));

		await userEvent.keyboard('{Enter}');

		await expect.element(page.getByText(requiredMessage())).toBeInTheDocument();
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits to the form named by form on Enter, from outside it', async () => {
		const { form, onsubmit } = await setupInForm();
		form.id = 'checkout';
		const outside = addToBody('<div></div>') as HTMLElement;
		await render(RadioGroup, {
			target: outside,
			props: { label: 'Dessert', options: fruits, form: 'checkout', value: 'apricot' }
		});
		const apricot = page
			.getByRole('radiogroup', { name: 'Dessert' })
			.getByRole('radio', { name: 'Apricot' });
		window.focus();
		await tabTo(apricot);

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('leaves Enter on focusable content of an option snippet to that content', async () => {
		const optionSnippet = createRawSnippet((item: () => RadioGroupOption) => ({
			render: () => `<span>${item().label} <a href="#info">info</a></span>`
		}));
		const { onsubmit } = await setupInForm({ option: optionSnippet });
		await focusByTab(radio('Apple info'));
		await userEvent.tab();
		const link = radio('Apple info').getByRole('link', { name: 'info' });
		await expect.element(link).toHaveFocus();
		const followed = vi.fn((event: Event) => {
			event.preventDefault();
		});
		link.element().addEventListener('click', followed);

		await userEvent.keyboard('{Enter}');

		expect(followed).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('takes focus and shows the browser’s message when outside the form it names', async () => {
		const { form, onsubmit } = await setupInForm({ value: 'apple' });
		form.id = 'checkout';
		const outside = addToBody('<div></div>') as HTMLElement;
		await render(RadioGroup, {
			target: outside,
			props: { label: 'Dessert', options: fruits, form: 'checkout', required: true }
		});
		const dessert = page.getByRole('radiogroup', { name: 'Dessert' });

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(dessert.getByRole('radio', { name: 'Apple' })).toHaveFocus();
		await expect.element(dessert).toHaveAttribute('aria-invalid', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries, reset } = await setupInForm();
		form.id = 'checkout';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(RadioGroup, {
			target: outside,
			props: {
				label: 'Dessert',
				options: fruits,
				name: 'dessert',
				form: 'checkout',
				value: 'apricot',
				onchange
			}
		});
		expect(entries()).toEqual([['dessert', 'apricot']]);
		const dessert = page.getByRole('radiogroup', { name: 'Dessert' });
		await dessert.getByRole('radio', { name: 'Blueberry' }).click();
		onchange.mockClear();

		await reset();

		await expect.poll(entries).toEqual([['dessert', 'apricot']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});
});
