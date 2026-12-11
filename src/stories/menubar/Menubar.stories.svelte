<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Menubar, type MenubarItem, type MenubarLabelledItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const menus: MenubarItem[] = [
		{
			value: 'file',
			label: 'File',
			items: [
				{ value: 'new', label: 'New' },
				{ value: 'open', label: 'Open' },
				{
					value: 'recent',
					label: 'Open recent',
					items: [
						{ value: 'notes', label: 'Notes.txt' },
						{ value: 'todo', label: 'Todo.txt' }
					]
				},
				{ type: 'separator' },
				{ value: 'print', label: 'Print', disabled: true },
				{ value: 'quit', label: 'Quit' }
			]
		},
		{
			value: 'edit',
			label: 'Edit',
			items: [
				{ value: 'undo', label: 'Undo' },
				{ value: 'redo', label: 'Redo' }
			]
		},
		{
			value: 'view',
			label: 'View',
			items: [
				{ type: 'checkbox', value: 'wrap', label: 'Word wrap' },
				{ type: 'checkbox', value: 'ruler', label: 'Ruler' },
				{ type: 'separator' },
				{
					type: 'radio-group',
					label: 'Zoom',
					items: [
						{ value: 'small', label: 'Small' },
						{ value: 'medium', label: 'Medium' },
						{ value: 'large', label: 'Large', disabled: true }
					]
				},
				{ type: 'separator' },
				{
					value: 'panels',
					label: 'Panels',
					items: [
						{ value: 'sidebar', label: 'Sidebar' },
						{ value: 'minimap', label: 'Minimap' }
					]
				}
			]
		},
		{
			value: 'window',
			label: 'Window',
			disabled: true,
			items: [{ value: 'minimize', label: 'Minimize' }]
		},
		{ value: 'help', label: 'Help' }
	];

	const arabicMenus: MenubarItem[] = [
		{
			value: 'file',
			label: 'ملف',
			items: [
				{ value: 'new', label: 'جديد' },
				{
					value: 'recent',
					label: 'الملفات الأخيرة',
					items: [
						{ value: 'notes', label: 'ملاحظات' },
						{ value: 'todo', label: 'مهام' }
					]
				}
			]
		},
		{
			value: 'edit',
			label: 'تحرير',
			items: [
				{ value: 'undo', label: 'تراجع' },
				{ value: 'redo', label: 'إعادة' }
			]
		}
	];

	const manyMenus: MenubarItem[] = [
		'File',
		'Edit',
		'Selection',
		'View',
		'Go',
		'Run',
		'Terminal',
		'Window',
		'Tools',
		'Help'
	].map((label) => ({
		value: label.toLowerCase(),
		label,
		items: Array.from({ length: 20 }, (_, index) => ({
			value: `${label.toLowerCase()}-${index + 1}`,
			label: `${label} command ${index + 1}`
		}))
	}));

	const shortcuts: Record<string, string> = { new: 'Ctrl+N', open: 'Ctrl+O', quit: 'Ctrl+Q' };

	async function focusMenubar({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('menuitem')[0]).toHaveFocus();
	}

	async function openMenu(context: StoryContext, index = 0) {
		await focusMenubar(context);
		for (let step = 0; step < index; step++) await context.userEvent.keyboard('{ArrowRight}');
		await context.userEvent.keyboard('{ArrowDown}');
		await expect(context.canvas.getByRole('menu')).toBeVisible();
	}

	/** Opens the first menu and the submenu of its item `keys` reach, with the key that opens it. */
	async function openSubmenu(context: StoryContext, keys = '{ArrowDown}{ArrowDown}{ArrowRight}') {
		await openMenu(context);
		await context.userEvent.keyboard(keys);
		await expect(context.canvas.getAllByRole('menu')).toHaveLength(2);
	}

	/** Opens the View menu, showing its checked items, and the submenu at its end. */
	async function openViewSubmenu(context: StoryContext) {
		await openMenu(context, 2);
		await context.userEvent.keyboard('{End}{ArrowRight}');
		await expect(context.canvas.getAllByRole('menu')).toHaveLength(2);
	}

	const { Story } = preview.meta({
		title: 'Components/Menubar',
		component: Menubar,
		tags: ['autodocs'],
		args: {
			label: 'Editor',
			items: menus,
			onselect: fn(),
			oncheckedchange: fn()
		},
		argTypes: {
			items: { control: false },
			checked: { control: false },
			item: { control: false },
			ref: { control: false },
			class: { control: false },
			onselect: { control: false },
			oncheckedchange: { control: false },
			onkeydown: { control: false }
		}
	});
</script>

{#snippet withShortcut(entry: MenubarLabelledItem)}
	<span class="entry">
		{entry.label}
		{#if shortcuts[entry.value]}
			<kbd>{shortcuts[entry.value]}</kbd>
		{/if}
	</span>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusMenubar} />

<Story name="Open menu" play={(context) => openMenu(context)} />

<Story name="Open submenu" play={(context) => openSubmenu(context)} />

<Story
	name="Checked items"
	args={{ checked: ['ruler', 'medium'] }}
	play={(context) => openMenu(context, 2)}
/>

<Story name="Item snippet" args={{ item: withShortcut }} play={(context) => openMenu(context)} />

<Story name="Many items" args={{ items: manyMenus }} play={(context) => openMenu(context, 9)} />

<Story
	name="Right to left"
	args={{ items: arabicMenus, label: 'المحرر' }}
	play={(context) => openSubmenu(context, '{ArrowDown}{ArrowLeft}')}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Menubar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ checked: ['ruler', 'medium'] }} play={openViewSubmenu}>
	{#snippet template(args)}
		<div class="brand">
			<Menubar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ checked: ['ruler', 'medium'] }} play={openViewSubmenu}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Menubar {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.entry {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
	}

	kbd {
		color: var(--ui-color-fg-muted);
		font: inherit;
	}
</style>
