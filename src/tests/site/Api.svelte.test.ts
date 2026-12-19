import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Api from '../../site/Api.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { resizeViewport } from '../fixtures/viewport.js';

const text = (element: Element) => element.textContent.replace(/\s+/g, ' ').trim();

/** The row of the prop `name`, whose header may go on past the name to its badges. */
const rowOf = (name: string) => page.getByRole('row', { name: new RegExp(`^${name}( |$)`) });

/** The row of the prop `name`: its header's text, and its cells' text. */
function propRow(name: string) {
	const row = rowOf(name);
	return {
		header: text(row.getByRole('rowheader').element()),
		cells: row.getByRole('cell').elements().map(text)
	};
}

describe('Api', () => {
	it('lists each prop with its type, default and comment', async () => {
		await render(Api, { module: 'tabs' });
		await expect.element(page.getByRole('table')).toBeVisible();
		expect(propRow('orientation')).toEqual({
			header: 'orientation',
			cells: ['TabsOrientation', "'horizontal'", '']
		});
		expect(propRow('value')).toEqual({
			header: 'value bindable',
			cells: ['string', '—', "The selected tab's value. Defaults to the first enabled tab."]
		});
		expect(propRow('tabs').header).toBe('tabs required');
	});

	it('marks required and bindable props with neutral Badges', async () => {
		await render(Api, { module: 'tabs' });
		const label = (prop: string, mark: string) => rowOf(prop).getByText(mark).element();

		for (const badge of [label('tabs', 'required'), label('value', 'bindable')]) {
			expect(badge).toHaveClass('badge');
			expect(badge).toHaveAttribute('data-variant', 'neutral');
		}
	});

	it('puts a props table wider than its container in a region named for the component, which Tab stops on', async () => {
		const target = addToBody('<div style="width: 12rem"></div>');
		await render(Api, { target, props: { module: 'tabs' } });
		const region = page.getByRole('region', { name: 'Tabs props' });
		await expect.element(region).toHaveAttribute('tabindex', '0');

		await focusByTab(region);
		expect(region.element().contains(page.getByRole('table').element())).toBe(true);
	});

	it('takes no tab stop or region for a props table that fits', async () => {
		await resizeViewport(1600, 896);
		await render(Api, { module: 'separator' });
		const scroller = page.getByRole('table').element().parentElement!;

		await expect.element(page.getByRole('table')).toBeVisible();
		await expect.poll(() => scroller.hasAttribute('tabindex')).toBe(false);
		expect(page.getByRole('region').elements()).toEqual([]);
	});

	it('names the element that takes other attributes, and the ones it leaves out', async () => {
		await render(Api, { module: 'tabs' });
		const line = page.getByText(/^…and every <div> attribute/);
		expect(text(line.element())).toBe(
			'…and every <div> attribute except aria-label, aria-orientation and role, which go to the div.'
		);
	});

	it('documents the folder’s other exports with their signatures, in code blocks', async () => {
		await render(Api, { module: 'combobox' });
		await expect.element(page.getByRole('heading', { name: 'labelContains' })).toBeVisible();
		const signature = page.getByText(
			'function labelContains(option: ComboboxOption, query: string): boolean;'
		);
		await expect.element(signature).toBeVisible();
		// In the library's CodeBlock, with no copy button: a signature is read, not pasted.
		expect(
			signature.element().closest('pre')?.parentElement?.closest('.code-block')
		).not.toBeNull();
		expect(page.getByRole('button').elements()).toEqual([]);
	});

	it('shows the backticked parts of a doc comment as code', async () => {
		await render(Api, { module: 'tabs' });
		const doc = page.getByText(/selects a tab as soon as the arrow keys focus it/);
		const code = doc
			.getByRole('code')
			.elements()
			.map((element) => element.textContent);
		expect(code).toEqual(['automatic', 'manual']);
		expect(text(doc.element())).toMatch(/^automatic selects a tab/);
	});
});
