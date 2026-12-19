import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { roomyTarget } from '../fixtures/add-to-body.js';
import { middleOf } from '../fixtures/rect.js';
import SiteCodeBlockFixture from '../fixtures/SiteCodeBlockFixture.svelte';

function setup(props: ComponentProps<typeof SiteCodeBlockFixture>) {
	return render(SiteCodeBlockFixture, { target: roomyTarget(), props });
}

// The library's CodeBlock has its own tests; these cover what the site passes it for a fence.
describe('the site’s CodeBlock', () => {
	it('renders the highlighted fence, marked with its language, and copies its code', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		const { container } = await setup({ code: 'pnpm add ui' });
		const block = container.querySelector('.code-block');

		expect(block).toHaveAttribute('data-language', 'sh');
		// The fence's own highlighted pre, in place of the library's plain one.
		expect(block?.querySelectorAll('pre')).toHaveLength(1);
		expect(block?.querySelector('pre')).toHaveClass('twinkleplop');
		await userEvent.click(page.getByRole('button', { name: 'Copy code' }));
		expect(writeText).toHaveBeenCalledExactlyOnceWith('pnpm add ui');
		await expect.element(page.getByRole('status')).toHaveTextContent('Copied');
	});

	it('announces a copy that fails', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
		await setup({ code: 'pnpm add ui' });
		await userEvent.click(page.getByRole('button', { name: 'Copy code' }));
		await expect.element(page.getByRole('status')).toHaveTextContent('Copy failed');
	});

	it('names the button after the fence’s title, and shows the title', async () => {
		await setup({ code: 'pnpm add ui', title: 'Install' });
		await expect.element(page.getByRole('button', { name: 'Copy code of Install' })).toBeVisible();
		await expect.element(page.getByText('Install', { exact: true })).toBeVisible();
	});

	it('has no button with nocopy, or with no code to copy', async () => {
		await setup({ code: 'pnpm add ui', nocopy: true });
		await setup({});
		await expect.element(page.getByText('pnpm add ui').first()).toBeVisible();
		expect(page.getByRole('button').elements()).toEqual([]);
	});

	it('centres the copy button on a one-line fence', async () => {
		const { container } = await setup({ code: 'pnpm add ui' });
		const pre = container.querySelector('pre')!;
		const button = page.getByRole('button', { name: 'Copy code' }).element();

		expect(middleOf(button.getBoundingClientRect())).toBeCloseTo(
			middleOf(pre.getBoundingClientRect()),
			0
		);
	});
});
