<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusButton({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('button', { name: 'Save' })).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Button',
		component: Button,
		tags: ['autodocs'],
		args: {
			children: save,
			onpressedchange: fn()
		},
		argTypes: {
			children: { control: false },
			ref: { control: false },
			class: { control: false },
			onclick: { control: false },
			onpressedchange: { control: false },
			type: { control: 'select', options: ['button', 'submit', 'reset'] },
			variant: { control: 'select', options: ['default', 'primary', 'danger'] },
			pressed: { control: 'boolean' }
		}
	});
</script>

{#snippet save()}
	Save
{/snippet}

{#snippet publish()}
	Publish
{/snippet}

{#snippet deleteLabel()}
	Delete
{/snippet}

{#snippet bold()}
	Bold
{/snippet}

{#snippet longLabel()}
	<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
		<path d="M3 8h10M9 4l4 4-4 4" />
	</svg>
	Save every change and continue to the payment and delivery details for this order
{/snippet}

{#snippet closeIcon()}
	<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
		<path d="M4 4l8 8M12 4l-8 8" />
	</svg>
{/snippet}

{#snippet arabicBold()}
	<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
		<path d="M4 2h5a3 3 0 0 1 0 6H4zM4 8h6a3 3 0 0 1 0 6H4z" />
	</svg>
	عريض
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusButton} />

<Story name="Disabled" args={{ disabled: true }} />

<Story name="Primary" args={{ variant: 'primary' }} />

<Story name="Primary focused" args={{ variant: 'primary' }} play={focusButton} />

<Story name="Danger" args={{ children: deleteLabel, variant: 'danger' }} />

<Story name="Danger disabled" args={{ children: deleteLabel, variant: 'danger', disabled: true }} />

<Story name="Toggle" args={{ children: bold, pressed: false }} />

<Story name="Toggle pressed" args={{ children: bold, pressed: true }} />

<Story
	name="Toggle pressed and disabled"
	args={{ children: bold, pressed: true, disabled: true }}
/>

<Story name="Long label" args={{ children: longLabel, style: 'max-inline-size: 20rem' }} />

<Story name="Icon only" args={{ children: closeIcon, 'aria-label': 'Close' }} />

<Story name="Right to left" args={{ children: arabicBold, pressed: true }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Button {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={focusButton}>
	{#snippet template(args)}
		<div class="brand">
			<Button {...args} />
			<Button {...args} children={bold} pressed={true} />
			<Button {...args} children={publish} variant="primary" />
			<Button {...args} children={deleteLabel} variant="danger" />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<Button {...args} />
			<Button {...args} children={bold} pressed={true} />
			<Button {...args} children={publish} variant="primary" />
			<Button {...args} children={deleteLabel} variant="danger" />
		</div>
	{/snippet}
</Story>

<style>
	/* The themes themselves are in src/stories/themes.css. */
	.brand,
	.forced-dark {
		display: flex;
		gap: var(--ui-space-2);
	}
</style>
