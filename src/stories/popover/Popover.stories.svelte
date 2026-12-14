<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, Popover } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusButton({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('button')[0]).toHaveFocus();
	}

	/** Opens the popover from the keyboard. */
	async function openPopover(context: StoryContext) {
		await focusButton(context);
		await context.userEvent.keyboard('{Enter}');
		await expect(context.canvas.getByRole('dialog')).toBeVisible();
	}

	const { Story } = preview.meta({
		title: 'Components/Popover',
		component: Popover,
		tags: ['autodocs'],
		args: {
			trigger: shareLabel,
			children: shareContent,
			onopenchange: fn()
		},
		argTypes: {
			trigger: { control: false },
			children: { control: false },
			heading: { control: false },
			ref: { control: false },
			class: { control: false },
			onopenchange: { control: false },
			onclick: { control: false },
			onkeydown: { control: false },
			onmousedown: { control: false },
			open: { control: 'boolean' },
			closeLabel: { control: 'text' },
			side: { control: 'select', options: ['top', 'bottom', 'start', 'end'] },
			align: { control: 'select', options: ['start', 'center', 'end'] }
		}
	});
</script>

{#snippet shareLabel()}
	Share
{/snippet}

{#snippet shareHeading()}
	Share file
{/snippet}

{#snippet shareContent()}
	<p class="text">Anyone with the link can view “Quarterly report.pdf”.</p>
	<Button>Copy link</Button>
{/snippet}

{#snippet textContent()}
	<p class="text">Saved two minutes ago. Changes save as you type.</p>
{/snippet}

{#snippet longContent()}
	{#each { length: 12 }, paragraph (paragraph)}
		<p class="text">
			Anyone in your organization with the link can view and comment on this file. People outside it
			need an invitation.
		</p>
	{/each}
	<Button>Copy link</Button>
{/snippet}

{#snippet infoIcon()}
	<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
		<circle cx="8" cy="4" r="1.5" />
		<rect x="7" y="7" width="2" height="7" rx="1" />
	</svg>
{/snippet}

{#snippet arabicLabel()}
	مشاركة
{/snippet}

{#snippet arabicHeading()}
	مشاركة الملف
{/snippet}

{#snippet arabicContent()}
	<p class="text">يمكن لأي شخص لديه الرابط عرض الملف.</p>
	<Button>نسخ الرابط</Button>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusButton} />

<Story name="Open" play={openPopover} />

<Story
	name="With a heading and a close button"
	args={{ heading: shareHeading, closeLabel: 'Close' }}
	play={openPopover}
/>

<Story
	name="With a close button and no heading"
	args={{ closeLabel: 'Close' }}
	play={openPopover}
/>

<Story name="Above, centered" args={{ side: 'top', align: 'center' }} play={openPopover}>
	{#snippet template(args)}
		<div class="room">
			<Popover {...args} />
		</div>
	{/snippet}
</Story>

<Story name="At the end, centered" args={{ side: 'end', align: 'center' }} play={openPopover} />

<Story name="At the start" args={{ side: 'start' }} play={openPopover}>
	{#snippet template(args)}
		<div class="room at-end">
			<Popover {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Below, aligned to the end" args={{ align: 'end' }} play={openPopover}>
	{#snippet template(args)}
		<div class="room at-end">
			<Popover {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Text only" args={{ children: textContent }} play={openPopover} />

<Story
	name="Icon only"
	args={{ trigger: infoIcon, 'aria-label': 'Save status', children: textContent }}
	play={openPopover}
/>

<Story name="Disabled" args={{ disabled: true }} />

<Story
	name="Long content"
	args={{ heading: shareHeading, closeLabel: 'Close', children: longContent }}
	play={openPopover}
/>

<Story
	name="Right to left"
	args={{
		trigger: arabicLabel,
		heading: arabicHeading,
		children: arabicContent,
		closeLabel: 'إغلاق'
	}}
	play={openPopover}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Popover {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ heading: shareHeading, closeLabel: 'Close' }} play={openPopover}>
	{#snippet template(args)}
		<div class="brand">
			<Popover {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ heading: shareHeading, closeLabel: 'Close' }}
	play={openPopover}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<Popover {...args} />
		</div>
	{/snippet}
</Story>

<style>
	/* The themes themselves are in src/stories/themes.css. */
	.text {
		margin-block: 0 var(--ui-space-2);
	}

	/* Room above the button, so the popover opens there rather than flipping below. */
	.room {
		padding-block-start: 10rem;
	}

	.at-end {
		display: flex;
		justify-content: flex-end;
	}
</style>
