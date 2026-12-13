<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { MenuButton, type MenuButtonEntry, type MenuButtonLabelledItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const actions: MenuButtonEntry[] = [
		{ value: 'open', label: 'Open' },
		{
			value: 'share',
			label: 'Share',
			items: [
				{ value: 'email', label: 'Email' },
				{ value: 'link', label: 'Copy link' }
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

	const arabicActions: MenuButtonEntry[] = [
		{ value: 'open', label: 'فتح' },
		{
			value: 'share',
			label: 'مشاركة',
			items: [
				{ value: 'email', label: 'البريد الإلكتروني' },
				{ value: 'link', label: 'نسخ الرابط' }
			]
		},
		{ value: 'rename', label: 'إعادة التسمية' }
	];

	const manyActions: MenuButtonEntry[] = Array.from({ length: 40 }, (_, index) => ({
		value: `layer-${index + 1}`,
		label: `Select layer ${index + 1} of the drawing`
	}));

	const shortcuts: Record<string, string> = { open: 'Ctrl+O', rename: 'F2' };

	async function focusButton({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('button')).toHaveFocus();
	}

	/** Opens the menu from the keyboard, then presses `keys` in it. */
	async function openMenu(context: StoryContext, keys?: string) {
		await focusButton(context);
		await context.userEvent.keyboard('{Enter}');
		await expect(context.canvas.getByRole('menu')).toBeVisible();
		if (keys) await context.userEvent.keyboard(keys);
	}

	/** Opens the menu with Up Arrow, focusing its last item, named `last`. */
	async function openAtEnd(context: StoryContext, last: string) {
		await focusButton(context);
		await context.userEvent.keyboard('{ArrowUp}');
		await expect(context.canvas.getByRole('menuitem', { name: last })).toHaveFocus();
	}

	/** Opens the menu and the submenu of its second item, with the key that opens it. */
	async function openSubmenu(context: StoryContext, key = '{ArrowRight}') {
		await openMenu(context, `{ArrowDown}${key}`);
		await expect(context.canvas.getAllByRole('menu')).toHaveLength(2);
	}

	const { Story } = preview.meta({
		title: 'Components/MenuButton',
		component: MenuButton,
		tags: ['autodocs'],
		args: {
			items: actions,
			children: actionsLabel,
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
			onclick: { control: false },
			onkeydown: { control: false }
		}
	});
</script>

{#snippet actionsLabel()}
	Actions
{/snippet}

{#snippet arabicLabel()}
	ملف
{/snippet}

{#snippet moreIcon()}
	<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
		<circle cx="3" cy="8" r="1.5" />
		<circle cx="8" cy="8" r="1.5" />
		<circle cx="13" cy="8" r="1.5" />
	</svg>
{/snippet}

{#snippet withShortcut(entry: MenuButtonLabelledItem)}
	<span class="entry">
		{entry.label}
		{#if shortcuts[entry.value]}
			<kbd>{shortcuts[entry.value]}</kbd>
		{/if}
	</span>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusButton} />

<Story name="Open menu" play={(context) => openMenu(context)} />

<Story name="Open submenu" play={(context) => openSubmenu(context)} />

<Story
	name="Checked items"
	args={{ checked: ['pinned', 'blue'] }}
	play={(context) => openMenu(context)}
/>

<Story name="Disabled" args={{ disabled: true }} />

<Story name="Disabled item focused" play={(context) => openAtEnd(context, 'Delete')} />

<Story
	name="Icon only"
	args={{ children: moreIcon, 'aria-label': 'More actions' }}
	play={(context) => openMenu(context)}
/>

<Story name="Item snippet" args={{ item: withShortcut }} play={(context) => openMenu(context)} />

<Story
	name="Many items"
	args={{ items: manyActions }}
	play={(context) => openAtEnd(context, 'Select layer 40 of the drawing')}
/>

<Story
	name="Right to left"
	args={{ items: arabicActions, children: arabicLabel }}
	play={(context) => openSubmenu(context, '{ArrowLeft}')}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<MenuButton {...args} />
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
			<MenuButton {...args} />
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
			<MenuButton {...args} />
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
