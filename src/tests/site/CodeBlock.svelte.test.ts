import type { ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { roomyTarget } from '../fixtures/add-to-body.js';
import CodeBlockFixture from '../fixtures/CodeBlockFixture.svelte';

function setup(props: ComponentProps<typeof CodeBlockFixture>) {
	return render(CodeBlockFixture, { target: roomyTarget(), props });
}

describe('CodeBlock', () => {
	it('copies the code and announces it', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup({ code: 'pnpm add ui' });
		await userEvent.click(page.getByRole('button', { name: 'Copy code' }));
		expect(writeText).toHaveBeenCalledExactlyOnceWith('pnpm add ui');
		await expect.element(page.getByRole('status')).toHaveTextContent('Copied');
	});

	it('clears the announcement, so the next copy is announced again', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup({ code: 'pnpm add ui' });
		const copy = page.getByRole('button', { name: 'Copy code' });
		const status = page.getByRole('status');
		vi.useFakeTimers();
		onTestFinished(() => {
			vi.useRealTimers();
		});
		await userEvent.click(copy);
		await expect.element(status).toHaveTextContent('Copied');
		await vi.advanceTimersByTimeAsync(2000);
		await expect.element(status).toHaveTextContent('');
		await userEvent.click(copy);
		await expect.element(status).toHaveTextContent('Copied');
	});

	it('announces a copy that fails', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
		await setup({ code: 'pnpm add ui' });
		await userEvent.click(page.getByRole('button', { name: 'Copy code' }));
		await expect.element(page.getByRole('status')).toHaveTextContent('Copy failed');
	});

	it('names the button after the title, and shows a tooltip on the icon-only button', async () => {
		await setup({ code: 'pnpm add ui', title: 'Install', caption: 'Then restart.' });
		const button = page.getByRole('button', { name: 'Copy code of Install' });
		await userEvent.tab();
		await expect.element(button).toHaveFocus();
		await expect.element(page.getByRole('tooltip')).toHaveTextContent('Copy code');
		await expect.element(button).toHaveAccessibleDescription('Copy code');
		await expect.element(page.getByText('Install', { exact: true })).toBeVisible();
		await expect.element(page.getByText('Then restart.')).toBeVisible();
	});

	it('has no button with nocopy, or with no code to copy', async () => {
		await setup({ code: 'pnpm add ui', nocopy: true });
		await setup({});
		await expect.element(page.getByText('pnpm add ui').first()).toBeVisible();
		expect(page.getByRole('button').elements()).toEqual([]);
	});
});
