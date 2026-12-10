import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Alert, type AlertProps } from '#lib';
import AlertFixture from '../fixtures/AlertFixture.svelte';
import { addToBody } from '../fixtures/add-to-body.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, resolvedColor, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';

const message = 'Your session expires in two minutes.';

async function setup(props: Partial<ComponentProps<typeof Alert>> = {}) {
	const result = await render(Alert, { children: textSnippet(message), ...props });
	return { ...result, alert: page.getByRole('alert') };
}

/** An alert whose message is plain text, which can be empty. */
async function setupText(props: ComponentProps<typeof AlertFixture> = {}) {
	const result = await render(AlertFixture, props);
	return { ...result, alert: page.getByRole('alert') };
}

describe('Alert', () => {
	it('is an alert holding its message', async () => {
		const { alert } = await setup();

		await expect.element(alert).toHaveTextContent(message);
	});

	it('renders rich content in its message', async () => {
		const { alert } = await setup({
			children: textSnippet('Payment failed. <a href="#billing">Update your card</a>')
		});

		await expect.element(alert).toHaveTextContent('Payment failed. Update your card');
		await expect
			.element(alert.getByRole('link', { name: 'Update your card' }))
			.toHaveAttribute('href', '#billing');
	});

	it('leaves focus where it was when it appears', async () => {
		const button = addToBody('<button type="button">Send</button>');
		await focusByTab(page.getByRole('button', { name: 'Send' }));

		const { alert } = await setup();

		await expect.element(alert).toBeVisible();
		expect(document.activeElement).toBe(button);
	});

	it('is passed over by Tab', async () => {
		const wrapper = addToBody(
			'<div><button type="button">Before</button><div></div><button type="button">After</button></div>'
		);
		await render(Alert, { target: wrapper.children[1], props: { children: textSnippet(message) } });

		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await focusByTab(page.getByRole('button', { name: 'After' }));
	});

	it('shows a new message in the same alert', async () => {
		const { alert, rerender } = await setupText();
		const element = alert.element();

		await rerender({ message: 'Connection lost.' });

		await expect.element(alert).toHaveTextContent('Connection lost.');
		expect(alert.element()).toBe(element);
	});

	it('stays in place, taking no room, while it has no message', async () => {
		const { alert, rerender } = await setupText({ message: '' });
		const element = alert.element();

		expect(alert.element().textContent).toBe('');
		expect(rect(element).height).toBe(0);
		expect(getComputedStyle(element).display).not.toBe('none');

		await rerender({ message: 'Connection lost.' });

		expect(alert.element()).toBe(element);
		expect(rect(element).height).toBeGreaterThan(0);
	});

	it('draws its box in the accent color, behind text in the foreground color', async () => {
		const { alert } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');
		overrideToken('--ui-border-width', '3px');

		const style = getComputedStyle(alert.element());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopWidth).toBe('3px');
		expect(style.borderTopColor).toBe('oklch(0.5 0.2 140)');
		expect(style.backgroundColor).toBe(
			resolvedColor('color-mix(in oklch, oklch(50% 0.2 140) 10%, var(--ui-color-bg))')
		);
		expect(style.color).toBe('oklch(0.3 0.1 30)');
	});

	it('pads its message by the spacing tokens', async () => {
		overrideToken('--ui-space-3', '13px');
		overrideToken('--ui-space-4', '17px');
		const { alert } = await setup();

		const style = getComputedStyle(alert.element());
		expect([style.paddingTop, style.paddingBottom]).toEqual(['13px', '13px']);
		expect([style.paddingLeft, style.paddingRight]).toEqual(['17px', '17px']);
	});

	it('draws its border in the system text color in forced colors mode', async () => {
		await forceColors();
		const { alert } = await setup();

		const [canvasText] = systemColors('CanvasText');
		const style = getComputedStyle(alert.element());
		expect(style.borderTopStyle).toBe('solid');
		expect(parseFloat(style.borderTopWidth)).toBeGreaterThan(0);
		expect(style.borderTopColor).toBe(canvasText);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Alert, { target: wrapper, props: { children: textSnippet(message) } });

		expect(fontOf(page.getByRole('alert').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { alert } = await setup();
		const radius = () => getComputedStyle(alert.element()).borderTopLeftRadius;
		expect(radius()).toBe('6px');

		overrideToken('--ui-radius-md', '12px');

		expect(radius()).toBe('12px');
	});
});

describe('Alert attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { alert } = await setup({ class: ['top', { hidden: false }], style: 'width: 30rem' });

		await expect.element(alert).toHaveClass('alert', 'top');
		await expect.element(alert).not.toHaveClass('hidden');
		expect(getComputedStyle(alert.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.flat { border-radius: 0 }</style>');
		const { alert } = await setup({ class: 'flat' });

		expect(getComputedStyle(alert.element()).borderTopLeftRadius).toBe('0px');
	});

	it('passes other attributes to the alert', async () => {
		const { alert } = await setup({ 'data-testid': 'expiry', id: 'expiry' });

		await expect.element(alert).toHaveAttribute('data-testid', 'expiry');
		await expect.element(alert).toHaveAttribute('id', 'expiry');
	});

	it('binds ref to the alert', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Alert, {
			children: textSnippet(message),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('alert').element());
	});

	it('keeps the attributes it owns', async () => {
		// @ts-expect-error `role` is owned.
		const owned: Partial<AlertProps> = { role: 'status' };
		const { alert } = await setup(owned);

		await expect.element(alert).toHaveAttribute('role', 'alert');
	});
});
