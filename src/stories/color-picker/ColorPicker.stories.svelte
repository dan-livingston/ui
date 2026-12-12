<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { ColorPicker } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusArea({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('slider', { name: 'Saturation and brightness' })).toHaveFocus();
	}

	const teal = '#0d9488';
	const white = '#ffffff';
	const black = '#000000';
	const red = '#ff0000';

	const areaText = (saturation: number, brightness: number) =>
		`${saturation}% saturation, ${brightness}% brightness`;
	const hueText = (hue: number) => `${hue} degrees`;
	const arabicNumber = (value: number) => value.toLocaleString('ar-EG');
	const arabicAreaText = (saturation: number, brightness: number) =>
		`التشبع ${arabicNumber(saturation)}٪، السطوع ${arabicNumber(brightness)}٪`;
	const arabicHueText = (hue: number) => `${arabicNumber(hue)} درجة`;

	const { Story } = preview.meta({
		title: 'Components/ColorPicker',
		component: ColorPicker,
		tags: ['autodocs'],
		args: {
			label: 'Accent color',
			areaLabel: 'Saturation and brightness',
			hueLabel: 'Hue',
			hexLabel: 'Hex',
			areaValueText: areaText,
			hueValueText: hueText,
			value: teal,
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			areaValueText: { control: false },
			hueValueText: { control: false },
			onchange: { control: false },
			value: { control: 'text' }
		}
	});
</script>

<Story name="Default" />

<Story name="Focused" play={focusArea} />

<Story name="White" args={{ value: white }} />

<Story name="Black" args={{ value: black }} />

<Story name="Full red" args={{ value: red }} />

<Story name="Disabled" args={{ disabled: true }} />

<Story
	name="With description and error"
	args={{ description: 'Used for links and buttons.', error: 'Too light to read on white.' }}
/>

<Story
	name="Long labels"
	args={{
		label: 'Accent color of links, buttons and focus rings across the whole dashboard',
		hexLabel: 'Hexadecimal color code',
		style: 'max-inline-size: 16rem'
	}}
/>

<Story
	name="Right to left"
	args={{
		label: 'لون التمييز',
		areaLabel: 'التشبع والسطوع',
		hueLabel: 'درجة اللون',
		hexLabel: 'الرمز',
		areaValueText: arabicAreaText,
		hueValueText: arabicHueText
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<ColorPicker {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={focusArea}>
	{#snippet template(args)}
		<div class="brand">
			<ColorPicker {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={focusArea}>
	{#snippet template(args)}
		<div class="forced-dark">
			<ColorPicker {...args} />
		</div>
	{/snippet}
</Story>
