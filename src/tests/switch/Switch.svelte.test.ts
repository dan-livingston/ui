import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Switch, type SwitchProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	formEntries,
	formOnPage
} from '../fixtures/form.js';
import { isOnTop } from '../fixtures/on-top.js';
import { innerRect, rect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Switch>> = {}) {
	const onchange = vi.fn();
	const result = await render(Switch, { label: 'Wi-Fi', onchange, ...props });
	const wifi = page.getByRole('switch', { name: 'Wi-Fi' });
	return { ...result, wifi, onchange, ...parts(wifi) };
}

/** The switch's unlabelled parts, reached from its input. */
function parts(input: Locator) {
	const track = () => input.element().nextElementSibling!;
	const thumb = () => track().firstElementChild!;
	const root = () => input.element().closest('.switch')!;
	return { track, thumb, root };
}

/** How far the thumb sits from the track's inline start and end, inside its border. */
function thumbGaps(track: Element, thumb: Element) {
	const inner = innerRect(track);
	const box = rect(thumb);
	return { left: box.left - inner.left, right: inner.right - box.right };
}

describe('Switch', () => {
	it('is an off switch named by its label', async () => {
		const { wifi } = await setup();

		await expect.element(wifi).toHaveAccessibleName('Wi-Fi');
		await expect.element(wifi).not.toBeChecked();
		await expect.element(page.getByText('Wi-Fi')).toBeVisible();
	});

	it('is on when checked', async () => {
		const { wifi } = await setup({ checked: true });

		await expect.element(wifi).toBeChecked();
	});

	it('is in the tab order', async () => {
		const { wifi } = await setup();

		await focusByTab(wifi);
	});

	it('toggles with Space, reporting each change', async () => {
		const { wifi, onchange } = await setup();
		await focusByTab(wifi);

		await userEvent.keyboard(' ');
		await expect.element(wifi).toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
		onchange.mockClear();

		await userEvent.keyboard(' ');
		await expect.element(wifi).not.toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('leaves Enter to the browser, as a native checkbox does', async () => {
		const { wifi, onchange } = await setup();
		await focusByTab(wifi);

		await userEvent.keyboard('{Enter}');

		await expect.element(wifi).not.toBeChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('toggles when clicked', async () => {
		const { wifi, onchange } = await setup();

		await userEvent.click(wifi);

		await expect.element(wifi).toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('toggles when its label is clicked', async () => {
		const { wifi, onchange } = await setup();

		await userEvent.click(page.getByText('Wi-Fi'));

		await expect.element(wifi).toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('takes a press anywhere on the track', async () => {
		const { wifi, track } = await setup();

		expect(isOnTop(wifi.element())).toBe(true);
		expect(rect(wifi.element())).toEqual(rect(track()));
	});

	it('shows a pointer cursor over the switch', async () => {
		const { wifi } = await setup();

		expect(getComputedStyle(wifi.element()).cursor).toBe('pointer');
	});

	it('takes its name from a consumer aria-labelledby after its own label', async () => {
		addToBody('<p id="device">on this laptop</p>');
		await setup({ 'aria-labelledby': 'device' });

		await expect.element(page.getByRole('switch')).toHaveAccessibleName('Wi-Fi on this laptop');
	});

	it('leaves Tab to the browser', async () => {
		const { wifi } = await setup();
		addToBody('<button type="button">After</button>');
		await focusByTab(wifi);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('writes the new state back through bind:checked', async () => {
		let checked: boolean | undefined = false;
		await render(Switch, {
			label: 'Wi-Fi',
			get checked() {
				return checked;
			},
			set checked(next) {
				checked = next;
			}
		});

		await userEvent.click(page.getByRole('switch'));

		expect(checked).toBe(true);
	});

	it('follows a new state from the parent', async () => {
		const { wifi, rerender, onchange } = await setup();

		await rerender({ checked: true });

		await expect.element(wifi).toBeChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('puts the switch at the start and the label after it', async () => {
		const { wifi, root } = await setup();
		const label = rect(page.getByText('Wi-Fi').element());

		expect(rect(wifi.element()).left).toBe(rect(root()).left);
		expect(label.left).toBeGreaterThan(rect(wifi.element()).right);
	});

	it('moves the thumb from the start of the track to its end when on', async () => {
		const { wifi, track, thumb } = await setup();
		expect(thumbGaps(track(), thumb()).left).toBeCloseTo(2, 0);

		await userEvent.click(wifi);

		await expect.poll(() => thumbGaps(track(), thumb()).right).toBeCloseTo(2, 0);
	});

	it('mirrors its layout and the thumb in right-to-left text', async () => {
		rightToLeftPage();
		const { wifi, root, track, thumb } = await setup();

		expect(rect(wifi.element()).right).toBe(rect(root()).right);
		expect(rect(page.getByText('Wi-Fi').element()).right).toBeLessThan(rect(wifi.element()).left);
		expect(thumbGaps(track(), thumb()).right).toBeCloseTo(2, 0);

		await userEvent.click(wifi);

		await expect.poll(() => thumbGaps(track(), thumb()).left).toBeCloseTo(2, 0);
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { wifi } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(wifi).toBeDisabled();
		});

		it('ignores clicks on it and its label', async () => {
			const { wifi, onchange } = await setup({ disabled: true });

			// Playwright waits for a disabled control, and a label of one, to be enabled before clicking.
			await userEvent.click(wifi, { force: true });
			await userEvent.click(page.getByText('Wi-Fi'), { force: true });

			await expect.element(wifi).not.toBeChecked();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('fades out', async () => {
			const { track } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(track()).opacity).toBe('0.3');
		});

		it('shows a not-allowed cursor', async () => {
			const { wifi } = await setup({ disabled: true });

			expect(getComputedStyle(wifi.element()).cursor).toBe('not-allowed');
		});
	});

	it('draws an off track in the border color, with a muted thumb', async () => {
		const { track, thumb } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-fg-muted', 'oklch(40% 0.1 200)');

		const style = getComputedStyle(track());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		expect(getComputedStyle(thumb()).backgroundColor).toBe('oklch(0.4 0.1 200)');
	});

	it('fills an on track with the accent color', async () => {
		const { track, thumb } = await setup({ checked: true });
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');

		expect(getComputedStyle(track()).backgroundColor).toBe('oklch(0.5 0.2 140)');
		expect(getComputedStyle(track()).borderTopColor).toBe('oklch(0.5 0.2 140)');
		expect(getComputedStyle(thumb()).backgroundColor).toBe('oklch(0.98 0.01 90)');
	});

	it('shows a focus ring in the accent color around the track when focused from the keyboard', async () => {
		const { wifi, track } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		expect(getComputedStyle(track()).outlineStyle).toBe('none');

		await focusByTab(wifi);

		const style = getComputedStyle(track());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('draws no focus ring for a click', async () => {
		const { wifi, track } = await setup();

		await userEvent.click(wifi);

		expect(getComputedStyle(track()).outlineStyle).toBe('none');
	});

	it('draws an on track in the selected item colors in forced colors mode', async () => {
		await forceColors();
		const { track, thumb } = await setup({ checked: true });
		const [selected, selectedText] = systemColors('SelectedItem', 'SelectedItemText');

		expect(getComputedStyle(track()).backgroundColor).toBe(selected);
		expect(getComputedStyle(thumb()).backgroundColor).toBe(selectedText);
	});

	it('draws an off thumb in the text color in forced colors mode', async () => {
		await forceColors();
		const { thumb } = await setup();

		expect(getComputedStyle(thumb()).backgroundColor).toBe(systemColors('CanvasText')[0]);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Switch, { target: wrapper, props: { label: 'Wi-Fi' } });

		expect(fontOf(page.getByText('Wi-Fi').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { thumb } = await setup();
		expect(rect(thumb()).width).toBe(16);

		overrideToken('--ui-space-4', '24px');

		expect(rect(thumb()).width).toBe(24);
	});
});

describe('Switch attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { wifi, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('switch', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(wifi).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { wifi, root } = await setup({
			name: 'wifi',
			'data-testid': 'wifi',
			title: 'Wireless'
		});

		await expect.element(wifi).toHaveAttribute('data-testid', 'wifi');
		await expect.element(wifi).toHaveAttribute('title', 'Wireless');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(root().querySelector('input[type="hidden"]')).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(Switch, {
			label: 'Wi-Fi',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('switch').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<SwitchProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'text' },
			// @ts-expect-error `role` is owned.
			{ role: 'checkbox' },
			// @ts-expect-error `aria-checked` is owned.
			{ 'aria-checked': 'true' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		const { wifi } = await setup(Object.assign({}, ...owned) as Partial<SwitchProps>);

		await expect.element(wifi).toHaveAttribute('type', 'checkbox');
		await expect.element(wifi).not.toBeChecked();
		await expect.element(wifi).not.toHaveAttribute('aria-checked');
		await expect.element(wifi).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { wifi, onchange } = await setup({ id: 'wireless' });

		await expect.element(wifi).toHaveAttribute('id', 'wireless');
		await expect.element(wifi).toHaveAccessibleName('Wi-Fi');
		await userEvent.click(page.getByText('Wi-Fi'));
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('stays off when a consumer onclick prevents the default', async () => {
		const onclick = vi.fn((event: MouseEvent) => {
			event.preventDefault();
		});
		const { wifi, onchange } = await setup({ onclick });

		await userEvent.click(wifi);

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expect.element(wifi).not.toBeChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { wifi } = await setup({ onfocus });

		await focusByTab(wifi);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('Switch in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof Switch>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(Switch, {
			target: form,
			props: { label: 'Wi-Fi', name: 'wifi', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' });
		const entries = () => formEntries(form);
		return { form, wifi, onchange, onsubmit, entries, unmount };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Uses more battery.', error: 'Turn it on.' },
			'Uses more battery. Turn it on.',
			true
		],
		['description only', { description: 'Uses more battery.' }, 'Uses more battery.', false],
		['error only', { error: 'Turn it on.' }, 'Turn it on.', true]
	])('links the %s to the switch', async (_, props, description, invalid) => {
		const { wifi } = await setupInForm(props);

		await expect.element(wifi).toHaveAccessibleDescription(description);
		for (const text of [props.description, props.error].filter((part) => part !== undefined)) {
			expect(page.getByText(text).element().closest('[aria-live]')).toBeNull();
		}
		if (invalid) await expect.element(wifi).toHaveAttribute('aria-invalid', 'true');
		else await expect.element(wifi).not.toHaveAttribute('aria-invalid');
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="saver">Battery saver turns it off.</p>');
		const { wifi } = await setupInForm({
			description: 'Uses more battery.',
			error: 'Turn it on.',
			'aria-describedby': 'saver'
		});

		await expect
			.element(wifi)
			.toHaveAccessibleDescription('Uses more battery. Turn it on. Battery saver turns it off.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { wifi } = await setupInForm();

		await expect.element(wifi).not.toHaveAttribute('aria-describedby');
		await expect.element(wifi).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, switch and error in that order', async () => {
		const { wifi } = await setupInForm({ description: 'Uses more battery.', error: 'Turn it on.' });
		const order = [
			page.getByText('Wi-Fi', { exact: true }),
			page.getByText('Uses more battery.'),
			wifi,
			page.getByText('Turn it on.')
		].map((part) => part.element());

		for (const [index, part] of order.slice(1).entries()) {
			expect(order[index].compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
				Node.DOCUMENT_POSITION_FOLLOWING
			);
		}
	});

	it('shows the description and error under the label', async () => {
		await setupInForm({ description: 'Uses more battery.', error: 'Turn it on.' });
		const label = rect(page.getByText('Wi-Fi', { exact: true }).element());
		const description = rect(page.getByText('Uses more battery.').element());
		const error = rect(page.getByText('Turn it on.').element());

		expect(description.left).toBe(label.left);
		expect(description.top).toBeGreaterThanOrEqual(label.bottom);
		expect(error.left).toBe(label.left);
		expect(error.top).toBeGreaterThanOrEqual(description.bottom);
	});

	it('draws the track border with --ui-color-danger given an error, on or off', async () => {
		const { wifi } = await setupInForm({ error: 'Turn it on.' });
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');
		const border = () => getComputedStyle(parts(wifi).track()).borderTopColor;
		expect(border()).toBe('oklch(0.5 0.2 30)');

		await userEvent.click(wifi);

		expect(border()).toBe('oklch(0.5 0.2 30)');
	});

	it('submits "on" under its name while on, as a checkbox does', async () => {
		const { entries } = await setupInForm({ checked: true });

		expect(entries()).toEqual([['wifi', 'on']]);
	});

	it('submits nothing while off', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([]);
	});

	it('submits its value while on', async () => {
		const { entries } = await setupInForm({ checked: true, value: 'enabled' });

		expect(entries()).toEqual([['wifi', 'enabled']]);
	});

	it('submits the new state once toggled', async () => {
		const { wifi, entries } = await setupInForm();

		await userEvent.click(wifi);
		expect(entries()).toEqual([['wifi', 'on']]);

		await userEvent.click(wifi);
		expect(entries()).toEqual([]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ checked: true, disabled: true });

		expect(entries()).toEqual([]);
	});

	it('blocks submission while required and off', async () => {
		const { form, wifi } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect((wifi.element() as HTMLInputElement).validity.valueMissing).toBe(true);

		await userEvent.click(wifi);

		expect(form.checkValidity()).toBe(true);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Turn it on.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial state on reset and reports the change', async () => {
		const { wifi, onchange, entries } = await setupInForm({ checked: true });
		await userEvent.click(wifi);
		onchange.mockClear();

		await clickReset();

		await expect.element(wifi).toBeChecked();
		await expect.poll(entries).toEqual([['wifi', 'on']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('restores an initially off switch on reset', async () => {
		const { wifi, onchange, entries } = await setupInForm();
		await userEvent.click(wifi);
		onchange.mockClear();

		await clickReset();

		await expect.element(wifi).not.toBeChecked();
		await expect.poll(entries).toEqual([]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('keeps a state set by the parent through a reset with nothing changed', async () => {
		const { wifi, onchange, entries } = await setupInForm({ checked: true });

		await clickReset();
		await afterReset();

		await expect.element(wifi).toBeChecked();
		expect(entries()).toEqual([['wifi', 'on']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, wifi, onchange, unmount } = await setupInForm();
		await userEvent.click(wifi);
		onchange.mockClear();
		const input = wifi.element() as HTMLInputElement;
		await unmount();
		// Its styles would stretch it over the page, in the way of the Reset button.
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, wifi, onchange } = await setupInForm();
		await userEvent.click(wifi);
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(wifi).toBeChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ checked: true });
		form.id = 'settings';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(Switch, {
			target: outside,
			props: { label: 'Bluetooth', name: 'bluetooth', form: 'settings', onchange }
		});
		const bluetooth = page.getByRole('switch', { name: 'Bluetooth' });
		await userEvent.click(bluetooth);
		expect(entries()).toEqual([
			['wifi', 'on'],
			['bluetooth', 'on']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(bluetooth).not.toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});
});
