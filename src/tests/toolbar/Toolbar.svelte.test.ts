import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Toolbar } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import ToolbarFixture from '../fixtures/ToolbarFixture.svelte';

async function setup(props: Partial<ComponentProps<typeof ToolbarFixture>> = {}) {
	const result = await render(ToolbarFixture, { props: { label: 'Formatting', ...props } });
	const toolbar = page.getByRole('toolbar', { name: 'Formatting' });
	const button = (name: string) => page.getByRole('button', { name, exact: true });
	return { ...result, toolbar, button };
}

/** The toolbar's controls that are in the tab order, in document order. */
const tabStops = () =>
	[
		...page
			.getByRole('toolbar')
			.element()
			.querySelectorAll<HTMLElement>('button, a, input:not([type="hidden"]), [tabindex]')
	].filter((element) => element.tabIndex === 0 && !element.matches(':disabled'));

/** The elements `locators` find, to compare with `tabStops()`. */
const elementsOf = (...locators: Locator[]) => locators.map((locator) => locator.element());

/**
 * Resolves once the resync the toolbar schedules when it starts watching sizes has run, so a test
 * can tell that a later change, and not that resync, moved the tab stop. A ResizeObserver reports
 * every new observation together, and the toolbar's, created first, queues its frame first.
 */
const sizesWatched = () =>
	new Promise((resolve) => {
		const observer = new ResizeObserver(() => {
			observer.disconnect();
			requestAnimationFrame(resolve);
		});
		observer.observe(page.getByRole('toolbar').element());
	});

describe('Toolbar', () => {
	it('renders a named horizontal toolbar around its controls', async () => {
		const { toolbar, button } = await setup();

		await expect.element(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
		for (const name of ['Bold', 'Italic', 'Underline']) {
			expect(toolbar.element().contains(button(name).element())).toBe(true);
		}
	});

	it('takes its name from a visible label through aria-labelledby', async () => {
		addToBody('<h2 id="format-heading">Format</h2>');
		await render(ToolbarFixture, { props: { 'aria-labelledby': 'format-heading' } });

		const toolbar = page.getByRole('toolbar');
		await expect.element(toolbar).toHaveAccessibleName('Format');
		await expect.element(toolbar).not.toHaveAttribute('aria-label');
	});

	it('puts only the first control in the tab order', async () => {
		const { button } = await setup();

		expect(tabStops()).toEqual(elementsOf(button('Bold')));
		await expect.element(button('Italic')).toHaveAttribute('tabindex', '-1');
		await expect.element(button('Underline')).toHaveAttribute('tabindex', '-1');
	});

	it('enters on the first control with Tab and leaves with the next Tab', async () => {
		const { button } = await setup();
		addToBody('<button type="button">After</button>');
		await focusByTab(button('Bold'));

		await userEvent.tab();

		await expect.element(button('After')).toHaveFocus();
		await userEvent.tab({ shift: true });
		await expect.element(button('Bold')).toHaveFocus();
	});

	it('moves to the next and previous control with the right and left arrows, wrapping', async () => {
		const { button } = await setup();
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Italic')).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		await expect.element(button('Bold')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(button('Underline')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(button('Italic')).toHaveFocus();
	});

	it('moves to the first and last control with Home and End', async () => {
		const { button } = await setup();
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{End}');
		await expect.element(button('Underline')).toHaveFocus();
		await userEvent.keyboard('{Home}');
		await expect.element(button('Bold')).toHaveFocus();
	});

	it('leaves the up and down arrows of a horizontal toolbar to the browser', async () => {
		const { button } = await setup();
		await focusByTab(button('Bold'));
		const position = scrolledPage();
		const [, top] = position();

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(button('Bold')).toHaveFocus();
		await expect.poll(() => position()[1]).toBeGreaterThan(top);
	});

	it('moves with the down and up arrows in a vertical toolbar, leaving left and right', async () => {
		const { toolbar, button } = await setup({ orientation: 'vertical' });
		await expect.element(toolbar).toHaveAttribute('aria-orientation', 'vertical');
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(button('Italic')).toHaveFocus();
		await userEvent.keyboard('{ArrowUp}{ArrowUp}');
		await expect.element(button('Underline')).toHaveFocus();
		const position = scrolledPage();
		const [left] = position();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Underline')).toHaveFocus();
		await expect.poll(() => position()[0]).toBeGreaterThan(left);
	});

	it('stacks a vertical toolbar’s controls', async () => {
		const { button } = await setup({ orientation: 'vertical' });

		const bold = button('Bold').element().getBoundingClientRect();
		const italic = button('Italic').element().getBoundingClientRect();
		expect(italic.top).toBeGreaterThanOrEqual(bold.bottom);
		expect(italic.left).toBe(bold.left);
	});

	it('swaps the left and right arrows in right-to-left text', async () => {
		rightToLeftPage();
		const { button } = await setup();
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(button('Italic')).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Bold')).toHaveFocus();
	});

	it('returns Tab to the control last focused', async () => {
		const { button } = await setup();
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{End}');

		expect(tabStops()).toEqual(elementsOf(button('Underline')));
		await userEvent.tab({ shift: true });
		expect(page.getByRole('toolbar').element().contains(document.activeElement)).toBe(false);
		await userEvent.tab();
		await expect.element(button('Underline')).toHaveFocus();
	});

	it('makes a clicked control the tab stop', async () => {
		const { button } = await setup();

		await userEvent.click(button('Italic'));

		expect(tabStops()).toEqual(elementsOf(button('Italic')));
		await expect.element(button('Italic')).toHaveAttribute('aria-pressed', 'true');
	});

	it('skips disabled controls', async () => {
		const { button } = await setup({ withDisabled: true });
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{ArrowRight}{ArrowRight}');

		await expect.element(button('Underline')).toHaveFocus();
	});

	it('skips controls that are hidden, aria-hidden, in a popover or kept out of the tab order', async () => {
		const { toolbar, button } = await setup({ withUnreachable: true });
		const unreachable = [...toolbar.element().querySelectorAll('button')].filter((element) =>
			['Hidden', 'Hidden by CSS', 'Decorative', 'In popover', 'Programmatic'].includes(
				element.textContent
			)
		);
		const tabIndexes = unreachable.map((element) => element.getAttribute('tabindex'));
		// Open, as a menu from a toolbar button would be: its controls belong to it, not the row.
		toolbar.element().querySelector<HTMLElement>('[popover]')!.showPopover();
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		await expect.element(button('Underline')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(button('Italic')).toHaveFocus();

		expect(unreachable).toHaveLength(5);
		expect(unreachable.map((element) => element.getAttribute('tabindex'))).toEqual(tabIndexes);
	});

	it('keeps the tab stop when focus moves into a popover inside the toolbar', async () => {
		const { toolbar, button } = await setup({ withUnreachable: true });
		await userEvent.click(button('Italic'));
		toolbar.element().querySelector<HTMLElement>('[popover]')!.showPopover();

		await userEvent.click(button('In popover'));

		await expect.element(button('In popover')).toHaveFocus();
		await expect.element(button('Italic')).toHaveAttribute('tabindex', '0');
		await expect.element(button('Bold')).toHaveAttribute('tabindex', '-1');
	});

	it('takes a control out of the tab order once it is no longer aria-hidden', async () => {
		const { toolbar, button } = await setup({ withUnreachable: true });
		await sizesWatched();

		toolbar.element().querySelector('[aria-hidden="true"]')!.removeAttribute('aria-hidden');

		await expect.element(button('Decorative')).toHaveAttribute('tabindex', '-1');
		expect((button('Bold').element() as HTMLElement).tabIndex).toBe(0);
	});

	it('enters on the first control that is not disabled', async () => {
		const { button } = await setup({ boldDisabled: true });

		await focusByTab(button('Italic'));
	});

	it('enters on the first control that is not hidden by CSS', async () => {
		const { button } = await setup({ boldHidden: true });

		await focusByTab(button('Italic'));
	});

	it('moves the tab stop on when CSS hides the tab stop', async () => {
		const { button } = await setup();
		await userEvent.click(button('Italic'));

		const italic = button('Italic').element() as HTMLElement;

		// An inline style is no attribute the toolbar watches, just as a class or media query isn't.
		italic.style.display = 'none';
		await expect.poll(tabStops).toEqual(elementsOf(button('Bold')));

		italic.style.display = '';
		await expect.element(button('Italic')).toHaveAttribute('tabindex', '-1');
		expect(tabStops()).toEqual(elementsOf(button('Bold')));
	});

	it('moves to a link like any other control', async () => {
		const { button } = await setup({ withLink: true });
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{End}');

		await expect.element(page.getByRole('link', { name: 'Help' })).toHaveFocus();
	});

	it('leaves every arrow key, Home and End to a text field', async () => {
		const { button } = await setup({ withField: true });
		const field = page.getByRole('textbox', { name: 'Find' });
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{End}');
		await expect.element(field).toHaveFocus();

		await userEvent.keyboard('moon{ArrowLeft}{ArrowLeft}{Home}{End}{ArrowLeft}s');

		await expect.element(field).toHaveFocus();
		await expect.element(field).toHaveValue('moosn');
	});

	it('leaves every arrow key to a text area', async () => {
		const { button } = await setup({ withTextarea: true });
		const notes = page.getByRole('textbox', { name: 'Notes' });
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{End}');
		await expect.element(notes).toHaveFocus();

		await userEvent.keyboard('ab{ArrowLeft}c{ArrowRight}d');

		await expect.element(notes).toHaveFocus();
		await expect.element(notes).toHaveValue('acbd');
	});

	it('leaves the arrow keys to a native select', async () => {
		const { button } = await setup({ withNativeSelect: true });
		const zoom = page.getByRole('combobox', { name: 'Zoom level' });
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{End}');
		await expect.element(zoom).toHaveFocus();
		// A closed native select acts on an arrow differently in each engine, if at all.
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{ArrowLeft}');

		await expect.element(zoom).toHaveFocus();
		expect(allowed()).toBe(true);
	});

	it('leaves the arrow keys to an editable region', async () => {
		const { button } = await setup({ withEditable: true });
		const caption = page.getByRole('textbox', { name: 'Caption' });
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{End}');
		await expect.element(caption).toHaveFocus();

		await userEvent.keyboard('{End}{ArrowLeft}s');

		await expect.element(caption).toHaveFocus();
		await expect.element(caption).toHaveTextContent('Moosn');
	});

	it('leaves the arrow keys to radio buttons, which move within their group', async () => {
		const { button } = await setup({ withRadios: true });
		const left = page.getByRole('radio', { name: 'Left' });
		const right = page.getByRole('radio', { name: 'Right' });
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{End}');
		await expect.element(right).toHaveFocus();

		await userEvent.keyboard('{ArrowLeft}');

		await expect.element(left).toHaveFocus();
		await expect.element(left).toBeChecked();
	});

	it('moves off a checkbox with the arrow keys like any button', async () => {
		const { button } = await setup({ withCheckbox: true });
		const ruler = page.getByRole('checkbox', { name: 'Ruler' });
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{End}');
		await expect.element(ruler).toHaveFocus();

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(button('Bold')).toHaveFocus();
	});

	it('finds its controls when the toolbar itself is in a popover', async () => {
		const popover = addToBody('<div popover="manual"></div>') as HTMLElement;
		popover.showPopover();
		await render(ToolbarFixture, { target: popover, props: { label: 'Formatting' } });
		const button = (name: string) => page.getByRole('button', { name, exact: true });

		expect(tabStops()).toEqual(elementsOf(button('Bold')));
		await userEvent.click(button('Bold'));
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Italic')).toHaveFocus();
	});

	it('leaves keys a control handles itself to that control', async () => {
		const { button } = await setup({ withSelect: true, withSlider: true });
		const font = page.getByRole('combobox', { name: 'Font' });
		const size = page.getByRole('slider', { name: 'Size' });
		await focusByTab(button('Bold'));
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(size).toHaveFocus();

		await userEvent.keyboard('{ArrowRight}{Home}');
		await expect.element(size).toHaveFocus();
		await expect.element(size).toHaveAttribute('aria-valuenow', '8');

		await userEvent.click(button('Underline'));
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(font).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(font).toHaveAttribute('aria-expanded', 'true');
		await expect.element(font).toHaveFocus();
		await userEvent.keyboard('{Escape}{ArrowLeft}');
		await expect.element(button('Underline')).toHaveFocus();
	});

	it.each(['Alt', 'Control', 'Meta'])(
		'leaves arrows held with %s to the browser',
		async (modifier) => {
			const { button } = await setup();
			await focusByTab(button('Bold'));
			// A modified arrow's default action, such as going back, can't be observed here.
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(`{${modifier}>}{ArrowRight}`);
			expect(allowed()).toBe(true);
			await userEvent.keyboard(`{/${modifier}}`);

			await expect.element(button('Bold')).toHaveFocus();
		}
	);

	it('moves the tab stop to the first control when the tab stop is removed', async () => {
		const { button, rerender } = await setup();
		await userEvent.click(button('Italic'));

		await rerender({ withoutItalic: true });

		await expect.poll(tabStops).toEqual(elementsOf(button('Bold')));
	});

	it('takes a control added later out of the tab order', async () => {
		const { button, rerender } = await setup();

		await rerender({ withLink: true });

		await expect
			.element(page.getByRole('link', { name: 'Help' }))
			.toHaveAttribute('tabindex', '-1');
		expect(tabStops()).toEqual(elementsOf(button('Bold')));
	});

	it('moves the tab stop on when the tab stop is disabled', async () => {
		const { button, rerender } = await setup({ withSlider: true });
		await userEvent.click(page.getByRole('slider', { name: 'Size' }));
		expect(tabStops()).toEqual(elementsOf(page.getByRole('slider', { name: 'Size' })));

		// A disabled slider drops its tabindex, which the toolbar must notice.
		await rerender({ withSlider: true, sliderDisabled: true });

		await expect.poll(tabStops).toEqual(elementsOf(button('Bold')));
		await expect.element(button('Italic')).toHaveAttribute('tabindex', '-1');
		await expect
			.element(page.getByRole('slider', { name: 'Size' }))
			.not.toHaveAttribute('tabindex');
		await userEvent.click(button('Bold'));
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(button('Underline')).toHaveFocus();
	});

	it('moves the tab stop on when the tab stop is a button that gets disabled', async () => {
		const { button, rerender } = await setup();
		await userEvent.click(button('Italic'));
		await sizesWatched();

		await rerender({ italicDisabled: true });
		await expect.poll(tabStops).toEqual(elementsOf(button('Bold')));

		await rerender({ italicDisabled: false });
		await expect.element(button('Italic')).toHaveAttribute('tabindex', '-1');
		expect(tabStops()).toEqual(elementsOf(button('Bold')));
	});

	it('moves the tab stop on when the tab stop drops its tabindex', async () => {
		const { button, rerender } = await setup({ withCustom: true });
		await userEvent.click(button('Zoom'));
		expect(tabStops()).toEqual(elementsOf(button('Zoom')));

		await rerender({ withCustom: true, customUnfocusable: true });

		await expect.poll(tabStops).toEqual(elementsOf(button('Bold')));
		await expect.element(button('Zoom')).not.toHaveAttribute('tabindex');
		await userEvent.click(button('Bold'));
		await userEvent.keyboard('{End}');
		await expect.element(button('Underline')).toHaveFocus();
	});

	it('takes controls out of the tab order once CSS shows them', async () => {
		const { button } = await setup({ style: 'display: none' });
		const toolbar = page
			.getByRole('toolbar', { name: 'Formatting', includeHidden: true })
			.element() as HTMLElement;

		// An inline style is no attribute the toolbar watches, just as a class or media query isn't.
		toolbar.style.display = '';

		await expect.poll(tabStops).toEqual(elementsOf(button('Bold')));
	});

	it('runs a consumer keydown handler first, which can keep the toolbar from moving', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'ArrowRight') event.preventDefault();
		});
		const { button } = await setup({ onkeydown });
		await focusByTab(button('Bold'));

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Bold')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(button('Underline')).toHaveFocus();

		expect(onkeydown).toHaveBeenCalledWith(expect.objectContaining({ key: 'ArrowLeft' }));
	});

	it('runs a consumer focusin handler alongside its own', async () => {
		const onfocusin = vi.fn();
		const { button } = await setup({ onfocusin });

		await userEvent.click(button('Italic'));

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(tabStops()).toEqual(elementsOf(button('Italic')));
	});

	it('puts other attributes, class and style on the toolbar and binds it as ref', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Toolbar, {
			label: 'Formatting',
			children: textSnippet('<button type="button">Bold</button>'),
			id: 'format-toolbar',
			class: ['mine', { hidden: false }],
			style: 'margin: 3px',
			'data-test': 'format',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		const element = page.getByRole('toolbar', { name: 'Formatting' }).element();
		expect(element.id).toBe('format-toolbar');
		expect(element.dataset.test).toBe('format');
		expect([...element.classList]).toEqual(expect.arrayContaining(['toolbar', 'mine']));
		expect(getComputedStyle(element).marginTop).toBe('3px');
		expect(ref).toBe(element);
	});
});
