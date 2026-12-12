<script module lang="ts">
	import { Separator, type SeparatorProps } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Separator',
		component: Separator,
		tags: ['autodocs'],
		argTypes: {
			ref: { control: false },
			class: { control: false },
			orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] }
		}
	});
</script>

{#snippet column(args: SeparatorProps)}
	<div class="column">
		<p>Profile</p>
		<Separator {...args} />
		<p>Sign out</p>
	</div>
{/snippet}

{#snippet row(args: SeparatorProps)}
	<div class="row">
		<a href="#profile">Profile</a>
		<Separator {...args} />
		<a href="#settings">Settings</a>
	</div>
{/snippet}

<Story name="Default" template={column} />

<Story name="Vertical" args={{ orientation: 'vertical' }} template={row} />

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			<div class="column">
				<p>Profile</p>
				<Separator {...args} />
				<p>Sign out</p>
			</div>
			{@render row({ orientation: 'vertical' })}
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<div class="column">
				<p>Profile</p>
				<Separator {...args} />
				<p>Sign out</p>
			</div>
			{@render row({ orientation: 'vertical' })}
		</div>
	{/snippet}
</Story>

<style>
	.column,
	.row {
		color: var(--ui-color-fg);
	}

	.column {
		display: grid;
		gap: var(--ui-space-2);
		inline-size: 16rem;
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	p {
		margin: 0;
	}
</style>
