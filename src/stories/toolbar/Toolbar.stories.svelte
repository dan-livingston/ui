<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Button, Select, Toolbar, type SelectOption } from '#lib';
	import preview from '../../../.storybook/preview';

	const fonts: SelectOption[] = [
		{ value: 'serif', label: 'Serif' },
		{ value: 'sans', label: 'Sans serif' },
		{ value: 'mono', label: 'Monospace' }
	];

	async function focusToolbar({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('button', { name: /Bold|عريض/ })[0]).toHaveFocus();
	}

	async function openFont({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('combobox', { name: 'Font' }));
		await expect(canvas.getByRole('listbox')).toBeVisible();
	}

	const { Story } = preview.meta({
		title: 'Components/Toolbar',
		component: Toolbar,
		tags: ['autodocs'],
		args: {
			label: 'Formatting',
			children: formatting
		},
		argTypes: {
			children: { control: false },
			ref: { control: false },
			class: { control: false },
			orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] }
		}
	});
</script>

{#snippet formatting()}
	<Button pressed={false}>Bold</Button>
	<Button pressed={false}>Italic</Button>
	<Button pressed={false}>Underline</Button>
{/snippet}

{#snippet withDisabled()}
	<Button pressed={false}>Bold</Button>
	<Button pressed={false} disabled>Italic</Button>
	<Button pressed={false}>Underline</Button>
{/snippet}

{#snippet mixed()}
	<Button pressed={true}>Bold</Button>
	<Button pressed={false}>Italic</Button>
	<Button>Copy</Button>
	<Button>Paste</Button>
	<a href="#help">Help</a>
	<Select label="Font" options={fonts} value="serif" />
{/snippet}

{#snippet icons()}
	<Button pressed={false} aria-label="Bold">
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 2h5a3 3 0 0 1 0 6H4zM4 8h6a3 3 0 0 1 0 6H4z" />
		</svg>
	</Button>
	<Button pressed={false} aria-label="Italic">
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M7 2h6M3 14h6M10 2 6 14" />
		</svg>
	</Button>
	<Button pressed={false} aria-label="Underline">
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 2v5a4 4 0 0 0 8 0V2M3 14h10" />
		</svg>
	</Button>
{/snippet}

{#snippet manyControls()}
	{#each ['Bold', 'Italic', 'Underline', 'Strikethrough', 'Superscript', 'Subscript', 'Code', 'Link', 'Quote', 'Clear formatting'] as name (name)}
		<Button pressed={false}>{name}</Button>
	{/each}
{/snippet}

{#snippet arabicFormatting()}
	<Button pressed={false}>عريض</Button>
	<Button pressed={false}>مائل</Button>
	<Button pressed={false}>تسطير</Button>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusToolbar} />

<Story name="Vertical" args={{ orientation: 'vertical' }} play={focusToolbar} />

<Story name="Disabled control" args={{ children: withDisabled }} />

<Story name="Mixed controls" args={{ children: mixed }} play={openFont} />

<Story name="Many controls" args={{ children: manyControls, style: 'max-inline-size: 20rem' }} />

<Story name="Icon buttons" args={{ children: icons }} play={focusToolbar} />

<Story name="Right to left" args={{ label: 'التنسيق', children: arabicFormatting }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Toolbar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={focusToolbar}>
	{#snippet template(args)}
		<div class="brand">
			<Toolbar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={focusToolbar}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Toolbar {...args} />
		</div>
	{/snippet}
</Story>
