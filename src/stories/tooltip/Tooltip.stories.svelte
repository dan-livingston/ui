<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Button, Tooltip, type TooltipTrigger } from '#lib';
	import preview from '../../../.storybook/preview';

	async function showTooltip({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('tooltip')).toBeVisible();
	}

	const { Story } = preview.meta({
		title: 'Components/Tooltip',
		component: Tooltip,
		tags: ['autodocs'],
		args: {
			text: 'Copy to clipboard',
			children: copy
		},
		argTypes: {
			children: { control: false },
			ref: { control: false },
			class: { control: false },
			onpointerenter: { control: false },
			onpointerleave: { control: false },
			side: { control: 'select', options: ['top', 'bottom', 'start', 'end'] },
			align: { control: 'select', options: ['start', 'center', 'end'] }
		}
	});
</script>

{#snippet copy(trigger: TooltipTrigger)}
	<Button {...trigger()} aria-label="Copy">
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<rect x="5" y="5" width="8" height="8" rx="1" />
			<path d="M3 11V4a1 1 0 0 1 1-1h7" />
		</svg>
	</Button>
{/snippet}

{#snippet arabicCopy(trigger: TooltipTrigger)}
	<Button {...trigger()}>نسخ</Button>
{/snippet}

<Story name="Default" play={showTooltip} />

<Story name="Closed" />

<Story name="Below" args={{ side: 'bottom' }} play={showTooltip} />

<Story name="At the start" args={{ side: 'start' }} play={showTooltip} />

<Story name="At the end" args={{ side: 'end' }} play={showTooltip} />

<Story name="Aligned to the start" args={{ align: 'start' }} play={showTooltip} />

<Story
	name="Long text"
	args={{
		text: 'Copies the link to this page, with the current filters and sort order, so you can share the exact view'
	}}
	play={showTooltip}
/>

<Story
	name="Right to left"
	args={{ text: 'انسخ إلى الحافظة', side: 'end', align: 'start', children: arabicCopy }}
	play={showTooltip}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Tooltip {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={showTooltip}>
	{#snippet template(args)}
		<div class="brand">
			<Tooltip {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={showTooltip}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Tooltip {...args} />
		</div>
	{/snippet}
</Story>
