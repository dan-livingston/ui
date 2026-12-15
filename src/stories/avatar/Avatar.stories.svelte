<script module lang="ts">
	import { Avatar } from '#lib';
	import preview from '../../../.storybook/preview';
	import { brokenPortrait, portrait } from './portraits';

	const { Story } = preview.meta({
		title: 'Components/Avatar',
		component: Avatar,
		tags: ['autodocs'],
		args: {
			name: 'Ada Lovelace',
			src: portrait('oklch(62% 0.09 230)')
		},
		argTypes: {
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="Initials" args={{ src: undefined }} />

<Story name="Picture that fails to load" args={{ src: brokenPortrait }} />

<Story
	name="Custom initials"
	args={{ name: 'Rear Admiral Grace Hopper', initials: 'GH', src: undefined }}
/>

<Story name="Decorative" args={{ decorative: true }}>
	{#snippet template(args)}
		<p class="byline">
			<Avatar {...args} />
			Ada Lovelace
		</p>
	{/snippet}
</Story>

<Story
	name="Large with wide initials"
	args={{ name: 'Wilhelmina Wainwright', src: undefined, style: 'inline-size: 8rem' }}
/>

<Story name="Themed" args={{ src: undefined }}>
	{#snippet template(args)}
		<div class="brand row">
			<Avatar {...args} />
			<Avatar {...args} src={portrait('oklch(50% 0.1 165)')} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ src: undefined }}>
	{#snippet template(args)}
		<div class="forced-dark row">
			<Avatar {...args} />
			<Avatar {...args} src={portrait('oklch(62% 0.09 230)')} />
		</div>
	{/snippet}
</Story>

<style>
	.byline {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin: 0;
		color: var(--ui-color-fg);
	}

	.row {
		display: flex;
		gap: var(--ui-space-2);
	}
</style>
