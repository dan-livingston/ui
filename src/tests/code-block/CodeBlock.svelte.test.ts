import type { ComponentProps } from 'svelte';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { CodeBlock } from '#lib';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody, roomyTarget } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { firstLineRect, middleOf, rect, textRect } from '../fixtures/rect.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { advanceableTimers } from '../fixtures/timers.js';
import { overrideToken } from '../fixtures/tokens.js';
import { copyable } from '../fixtures/code-block.js';

type Props = ComponentProps<typeof CodeBlock>;

async function setup(props: Partial<Props> = {}, target: HTMLElement = roomyTarget()) {
	const result = await render(CodeBlock, {
		target,
		props: { code: 'pnpm add ui', ...props }
	});
	const root = result.container.querySelector<HTMLElement>(':scope > .code-block')!;
	const pre = root.querySelector('pre')!;
	return { ...result, root, pre };
}

const copyButton = (name = 'Copy code') => page.getByRole('button', { name });

describe('CodeBlock', () => {
	it('shows the code as plain text in a pre holding a code, on a root with no role', async () => {
		const { root, pre } = await setup({ code: '<b>not bold</b>' });

		expect(root).not.toHaveAttribute('role');
		expect(pre.firstElementChild?.tagName).toBe('CODE');
		expect(pre.textContent).toBe('<b>not bold</b>');
		expect(pre.querySelector('b')).toBeNull();
	});

	it('copies the code and announces it', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup(copyable);

		await userEvent.click(copyButton());

		expect(writeText).toHaveBeenCalledExactlyOnceWith('pnpm add ui');
		await expect.element(page.getByRole('status')).toHaveTextContent('Copied');
	});

	it('copies the code, not the markup children render it with', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup({
			...copyable,
			children: textSnippet('<pre><code>$ <i>pnpm</i> add ui</code></pre>')
		});

		await userEvent.click(copyButton());

		expect(writeText).toHaveBeenCalledExactlyOnceWith('pnpm add ui');
	});

	it('clears the announcement after two seconds, so the next copy is announced again', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		const advance = advanceableTimers();
		await setup(copyable);
		const button = copyButton().element() as HTMLButtonElement;
		const status = page.getByRole('status');

		// A direct click, and a wait on the copy itself rather than a retrying assertion, so nothing
		// moves the faked time on before the timer is measured.
		button.click();
		await writeText.mock.results[0].value;
		flushSync();
		expect(status.element()).toHaveTextContent('Copied');
		advance(1999);
		expect(status.element()).toHaveTextContent('Copied');
		advance(1);
		expect(status.element()).toHaveTextContent('');

		button.click();
		await expect.element(status).toHaveTextContent('Copied');
	});

	it('announces a copy that fails', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
		await setup(copyable);

		await userEvent.click(copyButton());

		await expect.element(page.getByRole('status')).toHaveTextContent('Copy failed');
	});

	it('keeps the status region in the page, empty and taking no room, until there is news', async () => {
		await setup(copyable);
		const status = page.getByRole('status').element();

		expect(status).toHaveTextContent('');
		expect(rect(status).width).toBe(0);
	});

	it('names the icon-only copy button with copyLabel, and shows it as a tooltip', async () => {
		await setup({ ...copyable, copyLabel: 'Copy code of Install' });
		const button = copyButton('Copy code of Install');

		await userEvent.tab();

		await expect.element(button).toHaveFocus();
		expect(button.element()).toHaveAttribute('type', 'button');
		expect(button.element().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
		await expect.element(page.getByRole('tooltip')).toHaveTextContent('Copy code of Install');
	});

	it('draws a focus ring on the copy button in the accent color for keyboard focus', async () => {
		overrideAccent();
		await setup(copyable);

		await userEvent.tab();

		expectAccentFocusRing(copyButton().element());
	});

	it('tints the copy button with the accent on hover', async () => {
		overrideAccent();
		await setup(copyable);

		await expectAccentHoverTint(copyButton());
	});

	it('has no copy button or status region without copyLabel', async () => {
		await setup({ copiedMessage: 'Copied', copyFailedMessage: 'Copy failed' });

		expect(page.getByRole('button').elements()).toEqual([]);
		expect(page.getByRole('status').elements()).toEqual([]);
	});

	it('shows a title above the code, and squares the corners where they meet', async () => {
		const { root, pre } = await setup({ title: 'Install' });
		const title = page.getByText('Install', { exact: true }).element();

		expect(root.firstElementChild).toBe(title);
		expect(rect(title).bottom).toBeCloseTo(rect(pre).top, 0);
		expect(getComputedStyle(pre).borderStartStartRadius).toBe('0px');
		expect(getComputedStyle(title).borderStartStartRadius).not.toBe('0px');
	});

	it('rounds every corner of the code with no title', async () => {
		const { pre } = await setup();

		expect(getComputedStyle(pre).borderStartStartRadius).not.toBe('0px');
		expect(getComputedStyle(pre).borderEndEndRadius).not.toBe('0px');
	});

	it('renders children in place of the plain code, giving their pre the same look', async () => {
		const { pre: plain } = await setup();
		const look = getComputedStyle(plain);
		const { pre } = await setup({
			children: textSnippet('<pre class="highlighted"><code><i>pnpm</i> add ui</code></pre>')
		});
		const style = getComputedStyle(pre);

		expect(pre).toHaveClass('highlighted');
		expect(pre.parentElement?.querySelectorAll('pre')).toHaveLength(1);
		for (const property of [
			'marginBlockStart',
			'paddingInlineStart',
			'borderTopStyle',
			'borderStartStartRadius',
			'backgroundColor',
			'fontFamily',
			'whiteSpace'
		] as const) {
			expect(style[property], property).toBe(look[property]);
		}
		expect(style.marginBlockStart).toBe('0px');
		expect(style.whiteSpace).toBe('pre-wrap');
	});

	it('sets the code in a monospace font, at its own size inside the pre', async () => {
		const { pre } = await setup();

		expect(getComputedStyle(pre).fontFamily).toMatch(/monospace/);
		expect(getComputedStyle(pre.querySelector('code')!).fontSize).toBe(
			getComputedStyle(pre).fontSize
		);
	});

	it('sizes its title and message to the text it sits in', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		const target = addToBody('<div style="font-size: 32px"></div>') as HTMLElement;
		await setup({ ...copyable, title: 'Install' }, target);

		await userEvent.click(copyButton());

		const status = page.getByRole('status');
		await expect.element(status).toHaveTextContent('Copied');
		expect(getComputedStyle(page.getByText('Install').element()).fontSize).toBe('28px');
		expect(getComputedStyle(status.element()).fontSize).toBe('26px');
	});

	it('wraps a long line rather than overflowing the block', async () => {
		const target = addToBody('<div style="inline-size: 12rem"></div>') as HTMLElement;
		const { pre } = await setup({ code: 'x'.repeat(200) }, target);

		expect(pre.scrollWidth).toBeLessThanOrEqual(pre.clientWidth);
		expect(rect(pre).width).toBeCloseTo(rect(target).width, 0);
	});

	it('centres the copy button at the end of a one-line block', async () => {
		const { pre } = await setup(copyable);
		const button = rect(copyButton().element());

		expect(middleOf(button)).toBeCloseTo(middleOf(rect(pre)), 0);
		expect(button.right).toBeLessThan(rect(pre).right);
		expect(button.right).toBeGreaterThan(rect(pre).right - 32);
	});

	it('centres the copy button on the first line of a longer block', async () => {
		const { pre } = await setup({ ...copyable, code: 'a();\nb();\nc();' });
		const button = rect(copyButton().element());
		const style = getComputedStyle(pre);
		const lineHeight = parseFloat(style.lineHeight);
		// From the line box rather than the text's box, whose height differs between engines.
		const lineMiddle =
			rect(pre).top +
			parseFloat(style.borderTopWidth) +
			parseFloat(style.paddingTop) +
			lineHeight / 2;

		expect(middleOf(button)).toBeCloseTo(lineMiddle, 0);
		expect(rect(pre).height).toBeGreaterThan(lineHeight * 3);
	});

	it('leaves room for the copy button, so it never covers the end of a line', async () => {
		const target = addToBody('<div style="inline-size: 16rem"></div>') as HTMLElement;
		const { pre } = await setup({ ...copyable, code: 'x'.repeat(200) }, target);
		const firstLine = firstLineRect(pre.querySelector('code')!);

		expect(firstLine.right).toBeLessThanOrEqual(rect(copyButton().element()).left);
	});

	it('takes no room for a copy button it doesn’t have', async () => {
		const { pre } = await setup();

		expect(getComputedStyle(pre).paddingInlineEnd).toBe(getComputedStyle(pre).paddingInlineStart);
	});

	it('keeps the code and its button left to right on a right-to-left page, with the title at the start', async () => {
		rightToLeftPage();
		const { pre } = await setup({ ...copyable, code: 'a();', title: 'التثبيت' });
		const title = page.getByText('التثبيت').element();
		const button = rect(copyButton().element());
		const code = pre.querySelector('code')!;

		expect(getComputedStyle(pre).direction).toBe('ltr');
		expect(rect(code).left - rect(pre).left).toBeLessThan(32);
		expect(button.right).toBeGreaterThan(rect(pre).right - 32);
		const titleText = textRect(title);
		const titleStyle = getComputedStyle(title);
		const padding =
			parseFloat(titleStyle.paddingInlineStart) + parseFloat(titleStyle.borderInlineStartWidth);
		expect(titleText.right).toBeCloseTo(rect(title).right - padding, 0);
		expect(titleText.left - rect(title).left).toBeGreaterThan(padding * 2);
	});

	it('shows a message in its own direction on a left-to-right block', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup({ ...copyable, copiedMessage: 'تم النسخ.' });

		await userEvent.click(copyButton());

		const status = page.getByRole('status');
		await expect.element(status).toHaveTextContent('تم النسخ.');
		// Read right to left, the full stop ends the message at its left, not after it on the right.
		const text = status.element().firstChild!;
		const charRect = (offset: number) => {
			const range = document.createRange();
			range.setStart(text, offset);
			range.setEnd(text, offset + 1);
			return range.getBoundingClientRect();
		};
		const stop = text.textContent!.indexOf('.');
		expect(charRect(stop).left).toBeLessThan(charRect(0).left);
	});

	it('frames the code with the border, radius and space tokens, in the text color', async () => {
		overrideToken('--ui-color-border', 'oklch(50% 0.2 30)');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 250)');
		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-space-4', '19px');
		const { pre } = await setup();
		const style = getComputedStyle(pre);

		expect(style.borderTopColor).toBe('oklch(0.5 0.2 30)');
		expect(style.borderEndEndRadius).toBe('9px');
		expect(style.paddingInlineStart).toBe('19px');
		expect(style.color).toBe('oklch(0.3 0.1 250)');
	});

	it('puts other attributes and ref on the root, merging class', async () => {
		let ref: HTMLDivElement | null | undefined;
		const { container } = await render(CodeBlock, {
			target: roomyTarget(),
			props: {
				code: 'pnpm add ui',
				class: 'mine',
				id: 'install',
				'data-language': 'sh',
				get ref() {
					return ref;
				},
				set ref(element) {
					ref = element;
				}
			}
		});
		const root = container.querySelector(':scope > div');

		expect(root).toHaveClass('code-block', 'mine');
		expect(root).toHaveAttribute('id', 'install');
		expect(root).toHaveAttribute('data-language', 'sh');
		expect(ref).toBe(root);
	});
});
