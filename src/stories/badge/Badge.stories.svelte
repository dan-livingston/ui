<script module lang="ts">
	import { Badge, type BadgeProps, type BadgeVariant } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Badge',
		component: Badge,
		tags: ['autodocs'],
		args: {
			children: inProgress
		},
		argTypes: {
			children: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});

	// Shown beside the args-driven badge in the themed stories, so every tone is checked there.
	const toned: [BadgeVariant, string][] = [
		['accent', 'Review'],
		['success', 'Done'],
		['warning', 'High'],
		['danger', 'Urgent']
	];
</script>

{#snippet inProgress()}
	In progress
{/snippet}

{#snippet longLabel()}
	Waiting on review from the design systems team before the next release
{/snippet}

{#snippet every(args: BadgeProps)}
	<div class="row">
		<Badge {...args} />
		{#each toned as [variant, label] (variant)}
			<Badge {variant}>{label}</Badge>
		{/each}
	</div>
{/snippet}

<Story name="Default" />

<Story name="Accent" args={{ variant: 'accent' }} />

<Story name="Success" args={{ variant: 'success' }} />

<Story name="Warning" args={{ variant: 'warning' }} />

<Story name="Danger" args={{ variant: 'danger' }} />

<Story name="Long text" args={{ children: longLabel, variant: 'warning' }}>
	{#snippet template(args)}
		<p class="narrow">Status: <Badge {...args} /></p>
	{/snippet}
</Story>

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			{@render every(args)}
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			{@render every(args)}
		</div>
	{/snippet}
</Story>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.narrow {
		max-inline-size: 16rem;
		margin: 0;
		color: var(--ui-color-fg);
	}
</style>
