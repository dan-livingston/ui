import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { FieldGroup } from '#lib';
import FieldGroupFixture from '../fixtures/FieldGroupFixture.svelte';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { rect } from '../fixtures/rect.js';
import { overrideToken } from '../fixtures/tokens.js';

type Props = ComponentProps<typeof FieldGroupFixture>;

/** Renders the fixture's contact fields in a FieldGroup inside a container `width` pixels wide. */
async function setup(props: Props = {}, width = 600) {
	const target = addToBody(`<div style="inline-size: ${width}px"></div>`) as HTMLElement;
	const result = await render(FieldGroupFixture, { target, props });
	// A legend makes the group a named group; without one it has no role to query by.
	const legend = props.legend as string | undefined;
	const group = legend
		? page.getByRole('group', { name: legend }).element()
		: target.querySelector<HTMLElement>(':scope > .field-group')!;
	return { ...result, target, group };
}

const fieldRoot = (name: string) =>
	page.getByRole('textbox', { name }).element().closest('[data-ui-field]')!;

const fields = () => ['Name', 'Email', 'Message'].map((name) => rect(fieldRoot(name)));

describe('FieldGroup', () => {
	it('is a fieldset named by its legend, with a legend', async () => {
		await setup({ legend: 'Contact' });
		const group = page.getByRole('group', { name: 'Contact' });

		await expect.element(group).toBeInTheDocument();
		expect(group.element().tagName).toBe('FIELDSET');
		expect(group.element().firstElementChild).toBe(page.getByText('Contact').element());
	});

	it('has no role with an empty legend, and renders no legend', async () => {
		const { group } = await setup({ legend: '' });

		expect(group.tagName).toBe('DIV');
		expect(group.querySelector('legend')).toBeNull();
	});

	it('has no role without a legend', async () => {
		const { group } = await setup();

		expect(group.tagName).toBe('DIV');
		expect(group).not.toHaveAttribute('role');
		expect(page.getByRole('group').all()).toEqual([]);
	});

	it('stacks its fields one under another, each as wide as the group, a gap apart', async () => {
		overrideToken('--ui-space-4', '19px');
		const { group } = await setup();
		const [name, email, message] = fields();

		expect([name.width, email.width, message.width]).toEqual([600, 600, 600]);
		expect(rect(group).width).toBe(600);
		expect(email.top - name.bottom).toBeCloseTo(19, 1);
		expect(message.top - email.bottom).toBeCloseTo(19, 1);
	});

	it('lays its fields side by side in columns at least a field’s minimum width', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		overrideToken('--ui-space-4', '20px');
		await setup({ layout: 'columns' }, 600);
		const [name, email, message] = fields();

		// Three 180px columns and their gaps fit 600px, so each takes a third of what's left.
		for (const field of [name, email, message]) expect(field.width).toBeCloseTo(560 / 3, 0);
		expect(email.left - name.right).toBeCloseTo(20, 0);
		expect(message.left - email.right).toBeCloseTo(20, 0);
		expect(new Set([name.top, email.top, message.top]).size).toBe(1);
	});

	it('keeps a field its own height beside a taller one in its row', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		await setup({ layout: 'columns' }, 600);
		const [name, , message] = fields();

		// Message's text area is taller than Name's input: Name doesn't stretch to match it.
		expect(message.top).toBe(name.top);
		expect(name.bottom).toBeLessThan(message.bottom);
	});

	it('fills a flex row it sits in, laying its fields in columns there too', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		const { target, group } = await setup({ layout: 'columns' }, 600);
		target.style.display = 'flex';
		const [name, email, message] = fields();

		expect(rect(group).width).toBe(600);
		expect(new Set([name.top, email.top, message.top]).size).toBe(1);
	});

	it('wraps its columns onto more rows as the space narrows', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		overrideToken('--ui-space-4', '20px');
		await setup({ layout: 'columns' }, 400);
		const [name, email, message] = fields();

		expect([name.width, email.width, message.width]).toEqual([190, 190, 190]);
		expect(email.top).toBe(name.top);
		expect(message.left).toBe(name.left);
		expect(message.top).toBeGreaterThan(name.bottom);
	});

	it('keeps a column for each field that fits, filled or not, so a short row lines up', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		overrideToken('--ui-space-4', '20px');
		await setup({ layout: 'columns' }, 800);

		// Four 180px columns fit 800px, though only three hold a field.
		for (const field of fields()) expect(field.width).toBeCloseTo((800 - 3 * 20) / 4, 0);
	});

	it('lines up a field in a short last row with the columns above it', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		await setup({ layout: 'columns' }, 400);
		const [name, , message] = fields();

		expect(message.width).toBe(name.width);
	});

	it('shrinks its columns, and the fields in them, into a group narrower than a field', async () => {
		overrideToken('--ui-field-min-inline-size', '300px');
		const { group } = await setup({ layout: 'columns', legend: 'Contact' }, 150);

		expect(rect(group).width).toBe(150);
		expect(fields().map((field) => field.width)).toEqual([150, 150, 150]);
	});

	it('shrinks its stack, and the fields in it, into a group narrower than a field', async () => {
		overrideToken('--ui-field-min-inline-size', '300px');
		const { group } = await setup({ legend: 'Contact' }, 150);

		expect(rect(group).width).toBe(150);
		expect(fields().map((field) => field.width)).toEqual([150, 150, 150]);
	});

	it('keeps its fields as wide as a group narrower than its widest action', async () => {
		const { group } = await setup({ legend: 'Contact', withActions: true }, 40);

		expect(rect(group).width).toBe(40);
		expect(fields().map((field) => field.width)).toEqual([40, 40, 40]);
	});

	it('spans a field across the row with grid-column: 1 / -1', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		await setup({ layout: 'columns', wideMessage: true }, 600);
		const [name, , message] = fields();

		expect(message.width).toBeCloseTo(600, 0);
		expect(message.top).toBeGreaterThan(name.bottom);
	});

	it('sets its legend above the fields, in the heading weight and text color, a gap above them', async () => {
		overrideToken('--ui-space-3', '11px');
		overrideToken('--ui-font-weight-heading', '700');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 250)');
		await setup({ legend: 'Contact' });
		const legend = page.getByText('Contact').element();
		const style = getComputedStyle(legend);

		expect(fields()[0].top - rect(legend).bottom).toBeCloseTo(11, 1);
		expect([style.fontWeight, style.color]).toEqual(['700', 'oklch(0.3 0.1 250)']);
	});

	it('draws no frame around the fieldset, and sets its fields flush with the group', async () => {
		const { group } = await setup({ legend: 'Contact' });
		const style = getComputedStyle(group);

		expect(style.borderTopStyle).toBe('none');
		expect(style.paddingInlineStart).toBe('0px');
		expect(style.marginInlineStart).toBe('0px');
		expect(fields()[0].left).toBe(rect(group).left);
	});

	it('sets its actions in a row after the fields, at the end of the line, a gap apart', async () => {
		overrideToken('--ui-space-2', '9px');
		overrideToken('--ui-space-4', '19px');
		const { group } = await setup({ withActions: true });
		const cancel = rect(page.getByRole('button', { name: 'Cancel' }).element());
		const send = rect(page.getByRole('button', { name: 'Send' }).element());

		expect(send.right).toBeCloseTo(rect(group).right, 1);
		expect(send.left - cancel.right).toBeCloseTo(9, 1);
		expect(cancel.top).toBe(send.top);
		expect(cancel.top - fields()[2].bottom).toBeCloseTo(19, 1);
	});

	it('sets its actions across the whole row in the columns layout', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		const { group } = await setup({ layout: 'columns', withActions: true }, 600);
		const send = rect(page.getByRole('button', { name: 'Send' }).element());

		expect(send.right).toBeCloseTo(rect(group).right, 0);
		expect(send.top).toBeGreaterThan(fields()[2].bottom);
	});

	it('wraps its actions onto more lines where they don’t fit', async () => {
		await setup({ withActions: true }, 60);
		const cancel = rect(page.getByRole('button', { name: 'Cancel' }).element());
		const send = rect(page.getByRole('button', { name: 'Send' }).element());

		expect(send.top).toBeGreaterThanOrEqual(cancel.bottom);
	});

	it('sets its actions at the left end of the line in right-to-left text', async () => {
		rightToLeftPage();
		const { group } = await setup({ withActions: true });
		const cancel = rect(page.getByRole('button', { name: 'Cancel' }).element());
		const send = rect(page.getByRole('button', { name: 'Send' }).element());

		expect(send.left).toBe(rect(group).left);
		expect(cancel.left).toBeGreaterThan(send.right);
	});

	it('lays its columns out from the right in right-to-left text', async () => {
		rightToLeftPage();
		overrideToken('--ui-field-min-inline-size', '180px');
		const { group } = await setup({ layout: 'columns' }, 600);
		const [name, email] = fields();

		expect(name.right).toBe(rect(group).right);
		expect(email.right).toBeLessThan(name.left);
	});

	it('renders no actions row without actions', async () => {
		const { group } = await setup();

		expect(group.lastElementChild).toBe(fieldRoot('Message'));
	});

	it('follows a new layout from the parent', async () => {
		overrideToken('--ui-field-min-inline-size', '180px');
		const { rerender } = await setup();

		await rerender({ layout: 'columns' });

		const [name, email] = fields();
		expect(email.top).toBe(name.top);
	});
});

describe('FieldGroup attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { group } = await setup({
			class: ['contact', { hidden: false }],
			style: 'margin-block-start: 12px'
		});

		expect(group).toHaveClass('field-group', 'contact');
		expect(group).not.toHaveClass('hidden');
		expect(getComputedStyle(group).marginBlockStart).toBe('12px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.tight { gap: 3px }</style>');
		const { group } = await setup({ class: 'tight' });
		const [name, email] = fields();

		expect(getComputedStyle(group).rowGap).toBe('3px');
		expect(email.top - name.bottom).toBeCloseTo(3, 1);
	});

	it('passes other attributes to the group', async () => {
		const { group } = await setup({ legend: 'Contact', id: 'contact', 'aria-describedby': 'hint' });

		expect(group).toHaveAttribute('id', 'contact');
		expect(group).toHaveAttribute('aria-describedby', 'hint');
	});

	it('binds ref to the group', async () => {
		let ref: HTMLElement | null | undefined;
		await render(FieldGroup, {
			target: addToBody('<div></div>') as HTMLElement,
			props: {
				legend: 'Contact',
				children: createRawSnippet(() => ({ render: () => '<p>Fields</p>' })),
				get ref() {
					return ref;
				},
				set ref(element) {
					ref = element;
				}
			}
		});

		expect(ref).toBe(page.getByRole('group', { name: 'Contact' }).element());
	});
});
