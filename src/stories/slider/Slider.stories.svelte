<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Slider } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusThumb({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('slider')).toHaveFocus();
	}

	const percent = (value: number) => `${value}%`;
	const celsius = (value: number) => `${value}°C`;
	const arabicPercent = (value: number) => `${value.toLocaleString('ar-EG')}٪`;

	const { Story } = preview.meta({
		title: 'Components/Slider',
		component: Slider,
		tags: ['autodocs'],
		args: {
			label: 'Volume',
			value: 40,
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			valueText: { control: false },
			onchange: { control: false },
			value: { control: 'number' },
			min: { control: 'number' },
			max: { control: 'number' },
			step: { control: 'number' },
			pageStep: { control: 'number' }
		}
	});
</script>

<Story name="Default" />

<Story name="Focused" play={focusThumb} />

<Story name="With value text" args={{ valueText: percent }} />

<Story
	name="Custom range and step"
	args={{ label: 'Temperature', value: 21, min: 16, max: 28, step: 0.5, valueText: celsius }}
/>

<Story name="At the minimum" args={{ value: 0, valueText: percent }} />

<Story name="At the maximum" args={{ value: 100, valueText: percent }} />

<Story name="Vertical" args={{ orientation: 'vertical', valueText: percent }} />

<Story name="Disabled" args={{ disabled: true, valueText: percent }} />

<Story
	name="With description and error"
	args={{ description: 'Applies to alerts and calls.', error: 'Too loud for quiet hours.' }}
/>

<Story
	name="Long label"
	args={{
		label: 'Volume of alerts, calls and media played through the built-in speaker',
		valueText: percent,
		style: 'max-inline-size: 16rem'
	}}
/>

<Story name="Right to left" args={{ label: 'مستوى الصوت', valueText: arabicPercent }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Slider {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ valueText: percent }} play={focusThumb}>
	{#snippet template(args)}
		<div class="brand">
			<Slider {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ valueText: percent }} play={focusThumb}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Slider {...args} />
		</div>
	{/snippet}
</Story>
