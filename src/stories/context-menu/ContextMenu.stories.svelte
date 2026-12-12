<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, ContextMenu, type ContextMenuEntry, type ContextMenuLabelledItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const actions: ContextMenuEntry[] = [
		{ value: 'open', label: 'Open' },
		{
			value: 'open-with',
			label: 'Open with',
			items: [
				{ value: 'editor', label: 'Text editor' },
				{ value: 'viewer', label: 'Image viewer' }
			]
		},
		{ value: 'rename', label: 'Rename' },
		{ type: 'separator' },
		{ type: 'checkbox', value: 'pinned', label: 'Pinned' },
		{
			type: 'radio-group',
			label: 'Color',
			items: [
				{ value: 'red', label: 'Red' },
				{ value: 'blue', label: 'Blue' },
				{ value: 'green', label: 'Green', disabled: true }
			]
		},
		{ type: 'separator' },
		{ value: 'delete', label: 'Delete', disabled: true }
	];

	const arabicActions: ContextMenuEntry[] = [
		{ value: 'open', label: 'فتح' },
		{
			value: 'open-with',
			label: 'فتح باستخدام',
			items: [
				{ value: 'editor', label: 'محرر النصوص' },
				{ value: 'viewer', label: 'عارض الصور' }
			]
		},
		{ value: 'rename', label: 'إعادة التسمية' }
	];

	const manyActions: ContextMenuEntry[] = Array.from({ length: 40 }, (_, index) => ({
		value: `layer-${index + 1}`,
		label: `Select layer ${index + 1} of the drawing`
	}));

	const shortcuts: Record<string, string> = { open: 'Ctrl+O', rename: 'F2' };

	async function focusArea({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByText(/^Right-click|^انقر/).parentElement).toHaveFocus();
	}

	/** Opens the menu from the keyboard, then presses `keys` in it. */
	async function openMenu(context: StoryContext, keys?: string) {
		await focusArea(context);
		await context.userEvent.keyboard('{Shift>}{F10}{/Shift}');
		await expect(context.canvas.getByRole('menu')).toBeVisible();
		if (keys) await context.userEvent.keyboard(keys);
	}

	/** Opens the menu with End, focusing its last item, named `last`. */
	async function openAtEnd(context: StoryContext, last: string) {
		await openMenu(context, '{End}');
		await expect(context.canvas.getByRole('menuitem', { name: last })).toHaveFocus();
	}

	/** Tabs to the first button inside the area and opens the menu from it. */
	async function openFromInside({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('button', { name: 'notes.txt' })).toHaveFocus();
		await userEvent.keyboard('{Shift>}{F10}{/Shift}');
		await expect(canvas.getByRole('menu')).toBeVisible();
	}

	/** Opens the menu and the submenu of its second item, with the key that opens it. */
	async function openSubmenu(context: StoryContext, key = '{ArrowRight}') {
		await openMenu(context, `{ArrowDown}${key}`);
		await expect(context.canvas.getAllByRole('menu')).toHaveLength(2);
	}

	const { Story } = preview.meta({
		title: 'Components/ContextMenu',
		component: ContextMenu,
		tags: ['autodocs'],
		args: {
			label: 'File actions',
			items: actions,
			children: area,
			onselect: fn(),
			oncheckedchange: fn()
		},
		argTypes: {
			items: { control: false },
			checked: { control: false },
			children: { control: false },
			item: { control: false },
			ref: { control: false },
			class: { control: false },
			onselect: { control: false },
			oncheckedchange: { control: false },
			oncontextmenu: { control: false },
			onkeydown: { control: false },
			onfocusout: { control: false }
		}
	});
</script>

{#snippet area()}
	<div class="area">Right-click here</div>
{/snippet}

{#snippet arabicArea()}
	<div class="area">انقر بزر الفأرة الأيمن هنا</div>
{/snippet}

{#snippet files()}
	<div class="files">
		<Button>notes.txt</Button>
		<Button>photo.jpg</Button>
	</div>
{/snippet}

{#snippet withShortcut(entry: ContextMenuLabelledItem)}
	<span class="entry">
		{entry.label}
		{#if shortcuts[entry.value]}
			<kbd>{shortcuts[entry.value]}</kbd>
		{/if}
	</span>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusArea} />

<Story name="Open menu" play={(context) => openMenu(context)} />

<Story name="Open submenu" play={(context) => openSubmenu(context)} />

<Story
	name="Checked items"
	args={{ checked: ['pinned', 'blue'] }}
	play={(context) => openMenu(context)}
/>

<Story name="Disabled item focused" play={(context) => openAtEnd(context, 'Delete')} />

<Story name="Focusable content" args={{ tabindex: -1, children: files }} play={openFromInside} />

<Story name="Item snippet" args={{ item: withShortcut }} play={(context) => openMenu(context)} />

<Story
	name="Many items"
	args={{ items: manyActions }}
	play={(context) => openAtEnd(context, 'Select layer 40 of the drawing')}
/>

<Story
	name="Right to left"
	args={{ items: arabicActions, label: 'إجراءات الملف', children: arabicArea }}
	play={(context) => openSubmenu(context, '{ArrowLeft}')}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<ContextMenu {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Themed"
	args={{ checked: ['pinned', 'blue'] }}
	play={(context) => openSubmenu(context)}
>
	{#snippet template(args)}
		<div class="brand">
			<ContextMenu {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ checked: ['pinned', 'blue'] }}
	play={(context) => openSubmenu(context)}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<ContextMenu {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.area {
		display: grid;
		place-items: center;
		min-block-size: 6rem;
		padding: var(--ui-space-4);
		border: var(--ui-border-width) dashed var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		color: var(--ui-color-fg);
	}

	.files {
		display: flex;
		gap: var(--ui-space-2);
	}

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
