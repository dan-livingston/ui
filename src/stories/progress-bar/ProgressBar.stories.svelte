<script module lang="ts">
	import { ProgressBar } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/ProgressBar',
		component: ProgressBar,
		tags: ['autodocs'],
		args: {
			value: 40,
			label: 'Uploading'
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

<Story name="With value text" args={{ value: 3, max: 8, valueText: '3 of 8 files' }} />

<Story name="Indeterminate" args={{ value: undefined }} />

<Story name="Indeterminate with value text" args={{ value: undefined, valueText: 'Preparing…' }} />

<Story name="Empty" args={{ value: 0, valueText: '0%' }} />

<Story name="Complete" args={{ value: 100, valueText: '100%' }} />

<Story name="Without a visible label" args={{ label: undefined, 'aria-label': 'Upload' }} />

<Story
	name="Long label"
	args={{
		label: 'Uploading photos, videos and messages from this device to the cloud',
		valueText: '3 of 8 files',
		style: 'max-inline-size: 16rem'
	}}
/>

<Story name="Right to left" args={{ label: 'جارٍ الرفع', valueText: '٤٠٪' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<ProgressBar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ valueText: '40%' }}>
	{#snippet template(args)}
		<div class="brand">
			<ProgressBar {...args} />
			<ProgressBar {...args} value={undefined} valueText="Preparing…" />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ valueText: '40%' }}>
	{#snippet template(args)}
		<div class="forced-dark">
			<ProgressBar {...args} />
			<ProgressBar {...args} value={undefined} valueText="Preparing…" />
		</div>
	{/snippet}
</Story>
