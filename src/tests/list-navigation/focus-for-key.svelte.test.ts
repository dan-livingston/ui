import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { focusForKey, focusForOrientedKey } from '#lib/list-navigation/focus-for-key.js';
import type { Orientation } from '#lib/list-navigation/list-navigation.js';
import type { ElementEvent } from '#lib/events/composed.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { scrolledPage } from '../fixtures/scroll.js';

/**
 * A group of three buttons, plus one nested a level deeper, whose keydown moves focus with
 * `focusForKey` between the elements `selector` picks, by default the three: ArrowDown steps forward, wrapping, and End gives -1. Returns the indexes it
 * returned.
 */
function group(selector: Parameters<typeof focusForKey>[1] = ':scope > button') {
	const root = addToBody(`
		<div>
			<button type="button">One</button>
			<button type="button">Two</button>
			<button type="button">Three</button>
			<div><button type="button">Nested</button></div>
		</div>
	`) as HTMLElement;
	const indexFor = vi.fn((from: number, key: string) => {
		if (key === 'ArrowDown') return (from + 1) % 3;
		if (key === 'End') return -1;
		return undefined;
	});
	const returned: (number | undefined)[] = [];
	const prevented: boolean[] = [];
	root.addEventListener('keydown', (event) => {
		returned.push(
			focusForKey(event as ElementEvent<KeyboardEvent, HTMLElement>, selector, indexFor)
		);
		prevented.push(event.defaultPrevented);
	});
	const button = (name: string) => page.getByRole('button', { name });
	return { button, indexFor, returned, prevented };
}

describe('focusForKey', () => {
	it('focuses the element the index names, returning it and keeping the key from the browser', async () => {
		const { button, indexFor, returned, prevented } = group();
		await userEvent.click(button('Two'));

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(button('Three')).toHaveFocus();
		expect(indexFor).toHaveBeenCalledExactlyOnceWith(1, 'ArrowDown');
		await userEvent.keyboard('{ArrowDown}');

		await expect.element(button('One')).toHaveFocus();
		expect(indexFor).toHaveBeenCalledWith(2, 'ArrowDown');
		expect(returned).toEqual([2, 0]);
		expect(prevented).toEqual([true, true]);
	});

	it('leaves a key with no index to the browser, which acts on the element', async () => {
		const { button, returned } = group();
		const onclick = vi.fn();
		button('Two').element().addEventListener('click', onclick);
		await userEvent.click(button('Two'));
		onclick.mockClear();

		await userEvent.keyboard('{Enter}');

		await expect.element(button('Two')).toHaveFocus();
		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(returned).toEqual([undefined]);
	});

	it('leaves a key whose index is -1 to the browser, which scrolls', async () => {
		const { button, returned } = group();
		addToBody('<div style="block-size: 300vh"></div>');
		await userEvent.click(button('Two'));

		await userEvent.keyboard('{End}');

		await expect.poll(() => document.scrollingElement!.scrollTop).toBeGreaterThan(0);
		await expect.element(button('Two')).toHaveFocus();
		expect(returned).toEqual([undefined]);
	});

	it.each(['Alt', 'Control', 'Meta'])(
		'leaves keys held with %s to the browser',
		async (modifier) => {
			const { button, indexFor, returned } = group();
			await userEvent.click(button('Two'));
			// A modified arrow's default action, such as going back, can't be observed here.
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(`{${modifier}>}{ArrowDown}`);
			expect(allowed()).toBe(true);
			await userEvent.keyboard(`{/${modifier}}`);

			await expect.element(button('Two')).toHaveFocus();
			expect(indexFor).not.toHaveBeenCalled();
			expect(returned.at(-1)).toBeUndefined();
		}
	);

	it('ignores keys pressed on an element the selector does not match', async () => {
		const { button, indexFor, returned } = group();
		await userEvent.click(button('Nested'));

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(button('Nested')).toHaveFocus();
		expect(indexFor).not.toHaveBeenCalled();
		expect(returned).toEqual([undefined]);
	});

	it('moves between the elements a function returns for the handler element', async () => {
		const { button, returned } = group((container) =>
			[...container.querySelectorAll<HTMLElement>('button')].slice(1)
		);
		await userEvent.click(button('Nested'));

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(button('Two')).toHaveFocus();
		expect(returned).toEqual([0]);
	});
});

describe('focusForOrientedKey', () => {
	/** Four buttons, the second disabled, in an element with direction `dir`, whose keydown moves focus along `orientation`. */
	function row(orientation: Orientation, dir: 'ltr' | 'rtl' = 'ltr') {
		const root = addToBody(`
			<div dir="${dir}">
				<button type="button">One</button>
				<button type="button">Two</button>
				<button type="button">Three</button>
				<button type="button">Four</button>
			</div>
		`) as HTMLElement;
		const returned: (number | undefined)[] = [];
		root.addEventListener('keydown', (event) => {
			returned.push(
				focusForOrientedKey(
					event as ElementEvent<KeyboardEvent, HTMLElement>,
					':scope > button',
					[{}, { disabled: true }, {}, {}],
					orientation
				)
			);
		});
		return { button: (name: string) => page.getByRole('button', { name }), returned };
	}

	it.each([
		['horizontal', 'ltr', 'ArrowRight'],
		['horizontal', 'rtl', 'ArrowLeft'],
		['vertical', 'rtl', 'ArrowDown']
	] as const)(
		'in a %s %s list, %s moves forward, skipping disabled items',
		async (orientation, dir, key) => {
			const { button, returned } = row(orientation, dir);
			await userEvent.click(button('One'));

			await userEvent.keyboard(`{${key}}`);

			await expect.element(button('Three')).toHaveFocus();
			expect(returned).toEqual([2]);
		}
	);

	it('leaves the arrows across the list to the browser, which scrolls', async () => {
		const { button, returned } = row('vertical');
		const position = scrolledPage();
		await userEvent.click(button('One'));
		const before = position();

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(button('One')).toHaveFocus();
		expect(returned).toEqual([undefined]);
		await expect.poll(position).not.toEqual(before);
	});
});
