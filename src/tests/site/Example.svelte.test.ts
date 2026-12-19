import { describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import * as basic from '../../routes/(docs)/components/button/examples/Basic.svelte?example';
import * as toaster from '../../routes/(docs)/components/toast/examples/Toaster.svelte?example';
import ToastPage from '../../routes/(docs)/components/toast/+page.md';
import '#lib/styles/tokens.css';
import '../../site/site.css';
import Example from '../../site/Example.svelte';
import { addToBody, roomyTarget } from '../fixtures/add-to-body.js';
import { expectNoViolations } from '../fixtures/axe.js';
import { textsOf } from '../fixtures/element-texts.js';
import SitePage from '../fixtures/SitePage.svelte';
import { contentWidth, firstLineRect, middleOf } from '../fixtures/rect.js';

const fieldGroupForms = import.meta.glob<typeof basic>(
	'../../routes/\\(docs\\)/components/{calendar,checkbox,color-picker,combobox,date-picker,date-range-picker,listbox,number-field,otp-field,password-field,radio-group,range-calendar,search-field,select,slider,switch,text-area,text-field,time-field}/examples/Form.svelte',
	{ query: '?example', eager: true }
);

/** Form examples whose control keeps its own width at the start of the row, rather than filling it. */
const ownWidth = /\/(calendar|range-calendar)\//;

function setup(example: typeof basic = basic, label = 'Basic example') {
	return render(Example, { target: roomyTarget(), props: { example, label } });
}

/** Opens the Code tab, of the only Example shown or of `tablist`, and returns its panel. */
async function codePanel(tablist: Locator = page.getByRole('tablist')): Promise<HTMLElement> {
	await userEvent.click(tablist.getByRole('tab', { name: 'Code' }));
	// Only the selected tab's panel is in the accessibility tree, so this is the panel just opened.
	return page.getByRole('tabpanel', { name: 'Code' }).element() as HTMLElement;
}

describe('Example', () => {
	it('shows the live example first', async () => {
		await setup();
		await expect
			.element(page.getByRole('tab', { name: 'Preview' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect
			.element(
				page.getByRole('tabpanel', { name: 'Preview' }).getByRole('button', { name: 'Save' })
			)
			.toBeVisible();
	});

	it('shows the highlighted source in the Code tab, and copies it', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup();
		const code = (await codePanel()).querySelector('pre');
		expect(code?.textContent).toBe(basic.source);
		// Highlighted: the `import` keyword is colored apart from the text around it.
		const colors = new Set(
			[...code!.querySelectorAll('span')].map((span) => getComputedStyle(span).color)
		);
		expect(colors.size).toBeGreaterThan(1);
		await userEvent.click(page.getByRole('button', { name: 'Copy code' }));
		expect(writeText).toHaveBeenCalledExactlyOnceWith(basic.source);
	});

	it('leaves the source untitled when the example imports no module', async () => {
		await setup();
		const panel = await codePanel();
		expect(panel.querySelectorAll('pre')).toHaveLength(1);
		expect(panel.querySelector('.code-block > .title')).toBeNull();
	});

	it('shows each module the example imports after its source, titled, and copies each', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup(toaster, 'Toaster example');
		const panel = await codePanel();
		const files = [toaster, ...toaster.modules];
		expect(textsOf([...panel.querySelectorAll('.code-block > .title')])).toEqual([
			'Toaster.svelte',
			'toaster.ts',
			'drafts.ts'
		]);
		expect([...panel.querySelectorAll('pre')].map((pre) => pre.textContent)).toEqual(
			files.map((file) => file.source)
		);
		for (const file of files) {
			await userEvent.click(page.getByRole('button', { name: `Copy code of ${file.name}` }));
		}
		expect(writeText.mock.calls).toEqual(files.map((file) => [file.source]));
	});

	it('centres each file’s copy button on its first line, in the frame that drops its border', async () => {
		await setup(toaster, 'Toaster example');
		const panel = await codePanel();
		const files = [toaster, ...toaster.modules];

		for (const file of files) {
			const button = page.getByRole('button', { name: `Copy code of ${file.name}` }).element();
			const code = button.closest('.code-block')!.querySelector('pre code')!;
			expect(middleOf(button.getBoundingClientRect()), file.name).toBeCloseTo(
				middleOf(firstLineRect(code)),
				0
			);
		}
		expect(panel.querySelectorAll('pre')).toHaveLength(files.length);
	});

	it('rules a line between the files, and rounds only the last one’s bottom corners', async () => {
		await setup(toaster, 'Toaster example');
		const panel = await codePanel();
		const blocks = [...panel.querySelectorAll('.code-block')].map((block) =>
			getComputedStyle(block)
		);
		expect(blocks.map((block) => block.borderBlockStartStyle)).toEqual(['none', 'solid', 'solid']);
		// The example's own frame borders each title, so a title of its own would double it.
		for (const title of panel.querySelectorAll('.code-block > .title')) {
			expect(getComputedStyle(title).borderBlockStartStyle).toBe('none');
			expect(getComputedStyle(title).borderInlineStartStyle).toBe('none');
		}
		const radii = [...panel.querySelectorAll('pre')].map(
			(pre) => getComputedStyle(pre).borderEndStartRadius
		);
		expect(radii.slice(0, -1)).toEqual(['0px', '0px']);
		expect(radii.at(-1)).not.toBe('0px');
	});

	it('shows the Toast page’s Toaster example’s three files with no accessibility violations', async () => {
		await render(SitePage, { page: ToastPage });
		const panel = await codePanel(page.getByRole('tablist', { name: 'Toaster example' }));
		expect(textsOf([...panel.querySelectorAll('.code-block > .title')])).toEqual([
			'Toaster.svelte',
			'toaster.ts',
			'drafts.ts'
		]);
		await expectNoViolations();
	});

	it('finds the Form examples laid out with FieldGroup', () => {
		expect(Object.keys(fieldGroupForms)).toHaveLength(19);
	});

	// The preview is a flex row, which would size a form to its content.
	it.each(Object.entries(fieldGroupForms))(
		'%s fills the preview’s width with its FieldGroup',
		async (path, form) => {
			await render(Example, {
				// Wider than a form sized to its content, so one that doesn't fill the row shows.
				target: addToBody('<div style="inline-size: 60rem"></div>') as HTMLElement,
				props: { example: form, label: 'Form example' }
			});
			const preview = page.getByRole('tabpanel', { name: 'Preview' }).element();
			const content = preview.querySelector('.example-preview')!;
			const width = contentWidth(content);
			const group = content.querySelector('form > .field-group')!;
			expect(group.getBoundingClientRect().width, path).toBeCloseTo(width, 0);
			const fields = [...group.children].filter((child) => !child.matches('.actions'));
			expect(fields.length, path).toBeGreaterThan(0);
			for (const field of fields) {
				const rect = field.getBoundingClientRect();
				if (ownWidth.test(path)) {
					expect(rect.width, path).toBeLessThan(width / 2);
					expect(rect.left, path).toBeCloseTo(group.getBoundingClientRect().left, 0);
				} else {
					expect(rect.width, path).toBeCloseTo(width, 0);
				}
			}
		}
	);

	it('names its tablist', async () => {
		await setup();
		await expect.element(page.getByRole('tablist', { name: 'Basic example' })).toBeVisible();
	});
});
