<script module lang="ts">
	import { Meter } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Meter',
		component: Meter,
		tags: ['autodocs'],
		args: {
			value: 40,
			label: 'Storage'
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			value: { control: 'number' },
			min: { control: 'number' },
			max: { control: 'number' }
		}
	});
</script>

<Story name="Default" />

<Story name="With value text" args={{ valueText: '40 GB of 100 GB' }} />

<Story name="Custom range" args={{ value: 18, min: 10, max: 30, valueText: '18°C' }} />

<Story name="Empty" args={{ value: 0, valueText: '0%' }} />

<Story name="Full" args={{ value: 100, valueText: '100%' }} />

<Story name="Without a visible label" args={{ label: undefined, 'aria-label': 'Battery' }} />

<Story
	name="Long label"
	args={{
		label: 'Storage used by photos, videos and messages kept on this device',
		valueText: '40 GB of 100 GB',
		style: 'max-inline-size: 16rem'
	}}
/>

<Story name="Right to left" args={{ label: 'التخزين', valueText: '٤٠٪' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Meter {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ valueText: '40 GB of 100 GB' }}>
	{#snippet template(args)}
		<div class="brand">
			<Meter {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ valueText: '40 GB of 100 GB' }}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Meter {...args} />
		</div>
	{/snippet}
</Story>
