<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { ToggleGroup, type ToggleGroupItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const alignments: ToggleGroupItem[] = [
		{ value: 'left', label: 'Left' },
		{ value: 'center', label: 'Center' },
		{ value: 'right', label: 'Right' },
		{ value: 'justify', label: 'Justify' }
	];

	const arabicAlignments: ToggleGroupItem[] = [
		{ value: 'right', label: 'يمين' },
		{ value: 'center', label: 'وسط' },
		{ value: 'left', label: 'يسار' }
	];

	const textStyles: ToggleGroupItem[] = [
		{ value: 'bold', label: 'Bold' },
		{ value: 'italic', label: 'Italic' },
		{ value: 'underline', label: 'Underline' }
	];

	const manyStyles: ToggleGroupItem[] = [
		...textStyles,
		{ value: 'strikethrough', label: 'Strikethrough' },
		{ value: 'superscript', label: 'Superscript' },
		{ value: 'subscript', label: 'Subscript' },
		{ value: 'code', label: 'Inline code' },
		{ value: 'highlight', label: 'Highlight' },
		{ value: 'small-caps', label: 'Small capitals' },
		{ value: 'overline', label: 'Overline' }
	];

	const icons: Record<string, string> = {
		bold: 'M5 3h4a2.5 2.5 0 0 1 0 5H5zM5 8h5a2.5 2.5 0 0 1 0 5H5z',
		italic: 'M7 3h5M4 13h5M10 3 6 13',
		underline: 'M4 3v4a4 4 0 0 0 8 0V3M3 14h10'
	};

	async function focusItem({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('button', { pressed: true })[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/ToggleGroup',
		component: ToggleGroup,
		tags: ['autodocs'],
		args: {
			label: 'Text alignment',
			items: alignments,
			onchange: fn()
		},
		argTypes: {
			items: { control: false },
			value: { control: false },
			item: { control: false },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] }
		}
	});
</script>

{#snippet icon(textStyle: ToggleGroupItem)}
	<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
		<path d={icons[textStyle.value]} />
	</svg>
{/snippet}

<Story name="Default" />

<Story name="Focused" args={{ value: ['center'] }} play={focusItem} />

<Story name="With value" args={{ value: ['center'] }} />

<Story
	name="Multiple"
	args={{ label: 'Text style', items: textStyles, multiple: true, value: ['bold', 'underline'] }}
/>

<Story
	name="Disabled item"
	args={{
		items: alignments.map((alignment) => ({
			...alignment,
			disabled: alignment.value === 'justify'
		})),
		value: ['left']
	}}
/>

<Story name="Disabled" args={{ disabled: true, value: ['left'] }} />

<Story name="Vertical" args={{ orientation: 'vertical', value: ['center'] }} />

<Story
	name="Item snippet"
	args={{ label: 'Text style', items: textStyles, multiple: true, value: ['italic'], item: icon }}
	play={focusItem}
/>

<Story
	name="Many items"
	args={{ label: 'Text style', items: manyStyles, multiple: true, value: ['code', 'overline'] }}
/>

<Story
	name="Right to left"
	args={{ items: arabicAlignments, label: 'محاذاة النص', value: ['right'] }}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<ToggleGroup {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: ['center'] }} play={focusItem}>
	{#snippet template(args)}
		<div class="brand">
			<ToggleGroup {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: ['center'] }} play={focusItem}>
	{#snippet template(args)}
		<div class="forced-dark">
			<ToggleGroup {...args} />
		</div>
	{/snippet}
</Story>
