import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Api from '../../site/Api.svelte';

const text = (element: Element) => element.textContent.replace(/\s+/g, ' ').trim();

/** The row of the prop `name`: its header's text, and its cells' text. */
function propRow(name: string) {
	const row = page.getByRole('row', { name: new RegExp(`^${name}( |$)`) });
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

	it('names the element that takes other attributes, and the ones it leaves out', async () => {
		await render(Api, { module: 'tabs' });
		const line = page.getByText(/^…and every <div> attribute/);
		expect(text(line.element())).toBe(
			'…and every <div> attribute except aria-label, aria-orientation and role, which go to the div.'
		);
	});

	it('documents the folder’s other exports with their signatures', async () => {
		await render(Api, { module: 'combobox' });
		await expect.element(page.getByRole('heading', { name: 'labelContains' })).toBeVisible();
		await expect
			.element(
				page.getByText('function labelContains(option: ComboboxOption, query: string): boolean;')
			)
			.toBeVisible();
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
