import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Pagination, type PaginationProps } from '#lib';
import { addToBody, shadowTarget } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab, tabTo } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import {
	capRect,
	expectMinimumTarget,
	labelText,
	labelTextRect,
	middleOf,
	rect
} from '../fixtures/rect.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';
import { restoreUrl } from '../fixtures/url.js';

type Props = Partial<ComponentProps<typeof Pagination>>;

const required = {
	count: 20,
	label: 'Pagination',
	previousLabel: 'Previous',
	nextLabel: 'Next'
};

async function setup(props: Props = {}) {
	const onchange = vi.fn();
	const result = await render(Pagination, { ...required, onchange, ...props });
	const nav = page.getByRole('navigation');
	return { ...result, nav, onchange };
}

const pageButton = (name: string) => page.getByRole('button', { name, exact: true });
const pageLink = (name: string) => page.getByRole('link', { name, exact: true });
const previousButton = () => pageButton('Previous');
const nextButton = () => pageButton('Next');

/** The text of each entry in the list of pages, ellipses included. */
const shownEntries = () =>
	[...page.getByRole('navigation').element().querySelectorAll('li')].map((item) =>
		item.textContent.trim()
	);

/** The text of the controls marked as the current page. */
const currentPages = () =>
	[...page.getByRole('navigation').element().querySelectorAll('[aria-current]')].map((element) => [
		element.textContent.trim(),
		element.getAttribute('aria-current')
	]);

/** The arrow of a previous or next control. */
const arrowOf = (step: ReturnType<typeof pageButton>) => step.element().querySelector('svg')!;

/** The text of a previous or next control, without its arrow. */
const stepTextRect = (step: ReturnType<typeof pageButton>) =>
	labelTextRect(step.element().querySelector('span')!);

/** Which way an arrow's tip points on screen, measured from the path's ends to its middle. */
function pointing(step: ReturnType<typeof pageButton>) {
	const path = arrowOf(step).querySelector('path')!;
	const onScreen = (at: number) => path.getPointAtLength(at).matrixTransform(path.getScreenCTM()!);
	return onScreen(path.getTotalLength() / 2).x < onScreen(0).x ? 'left' : 'right';
}

const pageLabel = (number: string) => `Page ${number}`;

const href = (number: number) => `#page-${number}`;

/** Room for every control on one line, wider than the test frame. */
const oneLine = 'inline-size: 40rem';

describe('Pagination', () => {
	it('is a navigation landmark named by its label', async () => {
		const { nav } = await setup();

		await expect.element(nav).toHaveAccessibleName('Pagination');
	});

	it('takes its name from a consumer aria-labelledby', async () => {
		addToBody('<h2 id="results">Search results</h2>');
		const { nav } = await setup({ 'aria-labelledby': 'results' });

		await expect.element(nav).toHaveAccessibleName('Search results');
	});

	it('lists a button for each page shown, between the previous and next buttons', async () => {
		const { nav } = await setup();

		const list = nav.getByRole('list');
		expect(list.element().localName).toBe('ul');
		expect(shownEntries()).toEqual(['1', '2', '3', '4', '5', '…', '20']);
		const buttons = nav.getByRole('button').all();
		expect(buttons.map((button) => button.element().textContent.trim())).toEqual([
			'Previous',
			'1',
			'2',
			'3',
			'4',
			'5',
			'20',
			'Next'
		]);
		for (const button of buttons) {
			expect(button.element().localName).toBe('button');
			await expect.element(button).toHaveAttribute('type', 'button');
		}
		expect(list.element().contains(previousButton().element())).toBe(false);
		expect(list.element().contains(nextButton().element())).toBe(false);
	});

	it('shows every page, and no ellipsis, when they all fit', async () => {
		await setup({ count: 5 });

		expect(shownEntries()).toEqual(['1', '2', '3', '4', '5']);
	});

	it('shows the current page with its neighbours and the ends, around ellipses', async () => {
		await setup({ page: 10 });

		expect(shownEntries()).toEqual(['1', '…', '9', '10', '11', '…', '20']);
	});

	it('shows as many pages as siblingCount and boundaryCount ask for', async () => {
		await setup({ page: 10, siblingCount: 2, boundaryCount: 2 });

		expect(shownEntries()).toEqual(['1', '2', '…', '8', '9', '10', '11', '12', '…', '19', '20']);
	});

	it('hides the ellipses from assistive technology', async () => {
		const { nav } = await setup({ page: 10 });

		const ellipses = [...nav.element().querySelectorAll('li')].filter(
			(item) => item.textContent.trim() === '…'
		);
		expect(ellipses).toHaveLength(2);
		for (const ellipsis of ellipses) {
			expect(ellipsis.getAttribute('aria-hidden')).toBe('true');
			expect(rect(ellipsis).width).toBeGreaterThan(0);
		}
		expect(nav.getByRole('listitem').all()).toHaveLength(5);
	});

	it('marks the first page current by default, and no other', async () => {
		await setup();

		expect(currentPages()).toEqual([['1', 'page']]);
	});

	it('marks the page it is given as current', async () => {
		await setup({ page: 4 });

		expect(currentPages()).toEqual([['4', 'page']]);
	});

	it('shows the nearest page for a page out of range', async () => {
		await setup({ page: 99 });

		expect(currentPages()).toEqual([['20', 'page']]);
		await expect.element(nextButton()).toBeDisabled();
	});

	it('steps back from a page out of range to the page before the nearest', async () => {
		const { onchange } = await setup({ page: 99 });

		await previousButton().click();

		expect(onchange).toHaveBeenCalledExactlyOnceWith(19);
	});

	it('links back from a page out of range to the page before the nearest', async () => {
		await setup({ href, page: 99 });

		await expect.element(pageLink('Previous')).toHaveAttribute('href', '#page-19');
	});

	it('shows a single page, current, for fewer than one page', async () => {
		await setup({ count: 0 });

		expect(shownEntries()).toEqual(['1']);
		expect(currentPages()).toEqual([['1', 'page']]);
		await expect.element(previousButton()).toBeDisabled();
		await expect.element(nextButton()).toBeDisabled();
	});

	it('names each page by its number', async () => {
		await setup();

		await expect.element(pageButton('3')).toHaveAccessibleName('3');
	});

	it('names each page through pageLabel, keeping the number as its text', async () => {
		await setup({ pageLabel });

		await expect.element(pageButton('Page 3')).toHaveTextContent('3');
		await expect.element(pageButton('Page 20')).toBeInTheDocument();
	});

	it('names each page from its number as shown, so the name holds the visible text', async () => {
		await setup({ pageLabel, locale: 'ar-EG', count: 3000, page: 2498 });

		await expect.element(pageButton('Page ٢٤٩٨')).toHaveTextContent('٢٤٩٨');
	});

	it('writes page numbers in its locale’s digits', async () => {
		await setup({ locale: 'ar-EG', page: 12 });

		expect(shownEntries()).toEqual(['١', '…', '١١', '١٢', '١٣', '…', '٢٠']);
	});

	it('follows a page set by the parent', async () => {
		const { rerender, onchange } = await setup();

		await rerender({ page: 15 });

		expect(currentPages()).toEqual([['15', 'page']]);
		expect(shownEntries()).toEqual(['1', '…', '14', '15', '16', '…', '20']);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('leaves focus outside it alone when the parent changes the page', async () => {
		addToBody('<input aria-label="Search">');
		const { rerender } = await setup({ page: 19 });
		await userEvent.click(page.getByRole('textbox', { name: 'Search' }));

		await rerender({ page: 20 });

		await expect.element(page.getByRole('textbox', { name: 'Search' })).toHaveFocus();
	});

	it('follows a page count set by the parent', async () => {
		const { rerender } = await setup({ page: 4 });

		await rerender({ count: 4 });

		expect(shownEntries()).toEqual(['1', '2', '3', '4']);
		await expect.element(nextButton()).toBeDisabled();
	});

	it('moves focus on to the current page when a new page count disables the next button', async () => {
		const { rerender } = await setup({ page: 4 });
		await tabTo(nextButton(), 12);

		await rerender({ count: 4 });

		await expect.element(nextButton()).toBeDisabled();
		await expect.element(pageButton('4')).toHaveFocus();
	});

	describe('buttons', () => {
		it('goes to a clicked page, calling onchange', async () => {
			const { onchange } = await setup();

			await pageButton('4').click();

			expect(currentPages()).toEqual([['4', 'page']]);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(4);
		});

		it('writes the page back through bind:page', async () => {
			let current = $state(1);
			await render(Pagination, {
				...required,
				get page() {
					return current;
				},
				set page(next) {
					current = next;
				}
			});

			await pageButton('3').click();
			await nextButton().click();

			expect(current).toBe(4);
		});

		it('does not call onchange for the current page', async () => {
			const { onchange } = await setup({ page: 4 });

			await pageButton('4').click();

			expect(onchange).not.toHaveBeenCalled();
			expect(currentPages()).toEqual([['4', 'page']]);
		});

		it('goes to the next and previous page, calling onchange each time', async () => {
			const { onchange } = await setup({ page: 10 });

			await nextButton().click();
			expect(currentPages()).toEqual([['11', 'page']]);

			await previousButton().click();
			await previousButton().click();
			expect(currentPages()).toEqual([['9', 'page']]);
			expect(onchange.mock.calls).toEqual([[11], [10], [9]]);
		});

		it('disables the previous button on the first page', async () => {
			await setup();

			await expect.element(previousButton()).toBeDisabled();
			await expect.element(nextButton()).toBeEnabled();
		});

		it('disables the next button on the last page', async () => {
			await setup({ page: 20 });

			await expect.element(nextButton()).toBeDisabled();
			await expect.element(previousButton()).toBeEnabled();
		});

		it('ignores a click on a disabled button', async () => {
			const { onchange } = await setup();

			await previousButton().click({ force: true });

			expect(onchange).not.toHaveBeenCalled();
			expect(currentPages()).toEqual([['1', 'page']]);
		});

		it('keeps focus on the previous and next buttons while they can go further', async () => {
			await setup({ page: 10 });

			await nextButton().click();
			await expect.element(nextButton()).toHaveFocus();

			await previousButton().click();
			await expect.element(previousButton()).toHaveFocus();
		});

		it('moves focus on to the last page when the next button reaches it', async () => {
			await setup({ page: 19 });
			await tabTo(nextButton(), 12);

			await userEvent.keyboard('{Enter}');

			await expect.element(nextButton()).toBeDisabled();
			await expect.element(pageButton('20')).toHaveFocus();
		});

		it('moves focus on to the first page when the previous button reaches it', async () => {
			await setup({ page: 2 });

			await previousButton().click();

			await expect.element(previousButton()).toBeDisabled();
			await expect.element(pageButton('1')).toHaveFocus();
		});

		it('keeps focus on a page button as the pages around it change', async () => {
			await setup();
			await tabTo(pageButton('5'));

			await userEvent.keyboard('{Enter}');

			expect(shownEntries()).toEqual(['1', '…', '4', '5', '6', '…', '20']);
			await expect.element(pageButton('5')).toHaveFocus();
		});

		it('keeps focus on a clicked page button as the pages before it change', async () => {
			await setup({ page: 20 });

			await pageButton('16').click();

			expect(shownEntries()).toEqual(['1', '…', '15', '16', '17', '…', '20']);
			await expect.element(pageButton('16')).toHaveFocus();
		});

		it('keeps the next button in place as the page changes', async () => {
			await setup({ style: oneLine });
			const position = () => rect(nextButton().element()).left;
			const first = position();

			for (const target of ['5', '6', '20', '16', '1']) {
				await pageButton(target).click();
				expect(position()).toBe(first);
			}
		});

		it('moves focus through the previous button, the pages and the next button with Tab', async () => {
			await setup({ page: 10, count: 11 });
			await focusByTab(previousButton());

			for (const name of ['1', '7', '8', '9', '10', '11', 'Next']) {
				await userEvent.tab();
				await expect.element(pageButton(name)).toHaveFocus();
			}
		});

		it('moves focus on to the last page even after a consumer overwrites ref', async () => {
			const { rerender } = await setup({ page: 19 });
			await rerender({ ref: null });

			await nextButton().click();

			await expect.element(pageButton('20')).toHaveFocus();
		});

		it('moves focus on to the last page inside a shadow root', async () => {
			const { shadow, target } = shadowTarget();
			await render(Pagination, { target, props: { ...required, page: 19 } });

			await nextButton().click();

			await expect.element(nextButton()).toBeDisabled();
			expect(shadow.activeElement).toBe(pageButton('20').element());
		});

		it('activates a page with Space', async () => {
			const { onchange } = await setup();
			await tabTo(pageButton('3'));

			await userEvent.keyboard(' ');

			expect(onchange).toHaveBeenCalledExactlyOnceWith(3);
		});
	});

	describe('links', () => {
		it('makes every page a link to its URL', async () => {
			const { nav } = await setup({ href, page: 10 });

			expect(nav.getByRole('button').all()).toEqual([]);
			const links = nav.getByRole('list').getByRole('link').all();
			expect(links.map((link) => link.element().getAttribute('href'))).toEqual([
				'#page-1',
				'#page-9',
				'#page-10',
				'#page-11',
				'#page-20'
			]);
		});

		it('marks the current page’s link as current, and no other', async () => {
			await setup({ href, page: 10 });

			expect(currentPages()).toEqual([['10', 'page']]);
			await expect.element(pageLink('10')).toHaveAttribute('href', '#page-10');
		});

		it('names each link through pageLabel', async () => {
			await setup({ href, pageLabel });

			await expect.element(pageLink('Page 3')).toHaveAttribute('href', '#page-3');
		});

		it('links the previous and next pages, as rel prev and next', async () => {
			await setup({ href, page: 10 });

			await expect.element(pageLink('Previous')).toHaveAttribute('href', '#page-9');
			await expect.element(pageLink('Previous')).toHaveAttribute('rel', 'prev');
			await expect.element(pageLink('Next')).toHaveAttribute('href', '#page-11');
			await expect.element(pageLink('Next')).toHaveAttribute('rel', 'next');
		});

		it('keeps a disabled link with no URL at either end', async () => {
			const { rerender } = await setup({ href });

			const previous = pageLink('Previous');
			await expect.element(previous).toHaveAttribute('aria-disabled', 'true');
			await expect.element(previous).not.toHaveAttribute('href');
			await expect.element(pageLink('Next')).not.toHaveAttribute('aria-disabled');

			await rerender({ page: 20 });

			await expect.element(pageLink('Next')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(pageLink('Next')).not.toHaveAttribute('href');
			await expect.element(pageLink('Previous')).toHaveAttribute('href', '#page-19');
		});

		it('moves focus on to the last page when navigating keeps focus on the next link', async () => {
			const { rerender } = await setup({ href, page: 19 });
			await tabTo(pageLink('Next'), 12);

			await rerender({ page: 20 });

			await expect.element(pageLink('Next')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(pageLink('20')).toHaveFocus();
		});

		it('keeps focus on a next link that can still go further', async () => {
			const { rerender } = await setup({ href, page: 10 });
			await tabTo(pageLink('Next'), 12);

			await rerender({ page: 11 });

			await expect.element(pageLink('Next')).toHaveFocus();
		});

		it('leaves the page to the URL when a link is followed', async () => {
			restoreUrl();
			const { onchange } = await setup({ href });

			await pageLink('3').click();

			expect(location.hash).toBe('#page-3');
			expect(onchange).not.toHaveBeenCalled();
			expect(currentPages()).toEqual([['1', 'page']]);
		});

		it('looks like the buttons', async () => {
			await setup({ href, page: 10 });

			const link = getComputedStyle(pageLink('9').element());
			expect(link.textDecorationLine).toBe('none');
			expect(link.display).toBe('inline-flex');
		});
	});

	describe('styles', () => {
		it('fills the current page with --ui-color-accent', async () => {
			await setup({ page: 3 });
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');

			const current = getComputedStyle(pageButton('3').element());
			expect(current.backgroundColor).toBe('oklch(0.5 0.2 140)');
			expect(current.color).toBe('oklch(0.98 0.01 90)');
			expect(getComputedStyle(pageButton('4').element()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
		});

		it('marks the current page with the system selection colors in forced colors mode', async () => {
			await forceColors();
			await setup({ page: 3 });

			const [selectedItem, selectedItemText] = systemColors('SelectedItem', 'SelectedItemText');
			const current = getComputedStyle(pageButton('3').element());
			expect([current.backgroundColor, current.color]).toEqual([selectedItem, selectedItemText]);
			expect(getComputedStyle(pageButton('4').element()).backgroundColor).not.toBe(selectedItem);
		});

		it('tints a page’s background on hover, but not the current page or a disabled control', async () => {
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			overrideToken('--ui-color-bg', 'oklch(100% 0 none)');
			await setup();
			const background = (element: Element) => getComputedStyle(element).backgroundColor;
			const transparent = 'rgba(0, 0, 0, 0)';

			await userEvent.hover(pageButton('2'));
			expect(background(pageButton('2').element())).not.toBe(transparent);

			await userEvent.hover(previousButton(), { force: true });
			expect(background(previousButton().element())).toBe(transparent);

			const current = background(pageButton('1').element());
			await userEvent.hover(pageButton('1'));
			expect(background(pageButton('1').element())).toBe(current);
		});

		it('tints no disabled link on hover', async () => {
			await setup({ href });

			await userEvent.hover(pageLink('Previous'), { force: true });

			expect(getComputedStyle(pageLink('Previous').element()).backgroundColor).toBe(
				'rgba(0, 0, 0, 0)'
			);
		});

		it.each([
			['button', {}],
			['link', { href }]
		] as const)('gives every %s a target at least 24 pixels square', async (role, props) => {
			const { nav } = await setup({ page: 10, ...props });

			const controls = nav.getByRole(role).all();
			expect(controls).toHaveLength(7);
			for (const control of controls) expectMinimumTarget(control.element());
		});

		it('fades a disabled previous or next control', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			await setup({ href, page: 20 });

			expect(getComputedStyle(pageLink('Next').element()).opacity).toBe('0.3');
			expect(getComputedStyle(pageLink('Previous').element()).opacity).toBe('1');
		});

		it('fades a disabled button', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			await setup();

			expect(getComputedStyle(previousButton().element()).opacity).toBe('0.3');
		});

		it('draws a focus ring in the accent color on the focused control', async () => {
			await setup();
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			await tabTo(pageButton('2'));

			const style = getComputedStyle(pageButton('2').element());
			expect(style.outlineStyle).toBe('solid');
			expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		});

		it('draws a focus ring in the accent color on the focused link', async () => {
			await setup({ href });
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			await tabTo(pageLink('2'));

			const style = getComputedStyle(pageLink('2').element());
			expect(style.outlineStyle).toBe('solid');
			expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		});

		it('draws the ellipses in the muted color', async () => {
			const { nav } = await setup();
			overrideToken('--ui-color-fg-muted', 'oklch(60% 0.1 200)');

			const ellipsis = nav.element().querySelector('li[aria-hidden="true"]')!;
			expect(getComputedStyle(ellipsis).color).toBe('oklch(0.6 0.1 200)');
		});

		it('gives one- and two-digit pages the same width', async () => {
			await setup();

			expect(rect(pageButton('20').element()).width).toBe(rect(pageButton('2').element()).width);
		});

		it('spaces its controls by the spacing token', async () => {
			overrideToken('--ui-space-1', '10px');
			await setup();

			expect(rect(pageButton('2').element()).left - rect(pageButton('1').element()).right).toBe(10);
		});

		it('takes the surrounding font', async () => {
			const wrapper = fontWrapper();
			await render(Pagination, { target: wrapper, props: required });

			expect(fontOf(pageButton('1').element())).toEqual(fontOf(wrapper));
			expect(fontOf(nextButton().element())).toEqual(fontOf(wrapper));
		});

		it('styles itself with the design tokens, which consumers can override', async () => {
			await setup();
			const radius = () => getComputedStyle(pageButton('1').element()).borderTopLeftRadius;
			expect(radius()).toBe('6px');

			overrideToken('--ui-radius-md', '12px');

			expect(radius()).toBe('12px');
		});

		it('runs from left to right, each arrow pointing away from the pages', async () => {
			await setup({ style: oneLine });

			const previous = rect(previousButton().element());
			const first = rect(pageButton('1').element());
			const next = rect(nextButton().element());
			expect(previous.right).toBeLessThan(first.left);
			expect(next.left).toBeGreaterThan(rect(pageButton('20').element()).right);
			const arrow = arrowOf(previousButton());
			// The arrow's box holds only its ink, so the space-1 margin is all that parts it from its text.
			expect(stepTextRect(previousButton()).left - rect(arrow).right).toBeCloseTo(4, 0);
			expect([pointing(previousButton()), pointing(nextButton())]).toEqual(['left', 'right']);
			expect(rect(arrowOf(nextButton())).left - stepTextRect(nextButton()).right).toBeCloseTo(4, 0);
		});

		it('mirrors its layout in right-to-left text', async () => {
			rightToLeftPage();
			await setup({ style: oneLine });

			const previous = rect(previousButton().element());
			const next = rect(nextButton().element());
			expect(previous.left).toBeGreaterThan(rect(pageButton('1').element()).right);
			expect(next.right).toBeLessThan(rect(pageButton('20').element()).left);
			expect(rect(pageButton('1').element()).left).toBeGreaterThan(
				rect(pageButton('2').element()).left
			);
			// Each arrow points away from the pages, toward the side its button sits on.
			expect([pointing(previousButton()), pointing(nextButton())]).toEqual(['right', 'left']);
			expect(
				rect(arrowOf(previousButton())).left - stepTextRect(previousButton()).right
			).toBeCloseTo(4, 0);
			expect(stepTextRect(nextButton()).left - rect(arrowOf(nextButton())).right).toBeCloseTo(4, 0);
		});

		it.each([
			['its own font', undefined],
			['a surrounding font', fontWrapper]
		])(
			"in %s, runs each arrow from its text's baseline to its cap height, stroked like the text",
			async (_, wrapper) => {
				await render(Pagination, { target: wrapper?.(), props: required });

				for (const step of [previousButton(), nextButton()]) {
					const cap = capRect(labelText(step.element().querySelector('span')!));
					// As tall as the cap height and centred on it, the arrow rests on the baseline.
					expectTextSizedIcon(arrowOf(step), cap);
				}
			}
		);

		it("keeps each arrow on its text's line when the controls are squeezed", async () => {
			await setup({ style: 'inline-size: 1px' });

			for (const step of [previousButton(), nextButton()]) {
				const cap = capRect(labelText(step.element().querySelector('span')!));
				expect(middleOf(rect(arrowOf(step)))).toBeCloseTo(middleOf(cap), 0);
			}
		});
	});
});

describe('Pagination attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { nav } = await setup({ class: ['results', { hidden: false }], style: 'width: 40rem' });

		await expect.element(nav).toHaveClass('pagination', 'results');
		await expect.element(nav).not.toHaveClass('hidden');
		expect(getComputedStyle(nav.element()).width).toBe('640px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.muted { color: oklch(40% 0.1 100) }</style>');
		const { nav } = await setup({ class: 'muted' });

		expect(getComputedStyle(nav.element()).color).toBe('oklch(0.4 0.1 100)');
	});

	it('passes other attributes to the nav', async () => {
		const { nav } = await setup({ 'data-testid': 'pages', id: 'results-pages' });

		await expect.element(nav).toHaveAttribute('data-testid', 'pages');
		await expect.element(nav).toHaveAttribute('id', 'results-pages');
	});

	it('binds ref to the nav', async () => {
		let ref: HTMLElement | null | undefined;
		await render(Pagination, {
			...required,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('navigation').element());
	});

	it('keeps the attributes it owns', async () => {
		// @ts-expect-error `aria-label` is owned.
		const owned: Partial<PaginationProps> = { 'aria-label': 'Pages' };
		const { nav } = await setup(owned);

		await expect.element(nav).toHaveAttribute('aria-label', 'Pagination');
	});
});
