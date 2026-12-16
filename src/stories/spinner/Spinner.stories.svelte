<script module lang="ts">
	import { Spinner } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Spinner',
		component: Spinner,
		tags: ['autodocs'],
		args: {
			label: 'Loading'
		},
		argTypes: {
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="Without a visible label" args={{ label: undefined, 'aria-label': 'Loading' }} />

<Story
	name="Long label"
	args={{
		label: 'Fetching your messages, contacts and calendar from the server',
		style: 'max-inline-size: 16rem'
	}}
/>

<Story name="Right to left" args={{ label: 'جارٍ التحميل' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Spinner {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			<Spinner {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<Spinner {...args} />
		</div>
	{/snippet}
</Story>
