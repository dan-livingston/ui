<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { WindowSplitter } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusSplitter({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('separator')).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/WindowSplitter',
		component: WindowSplitter,
		tags: ['autodocs'],
		args: {
			label: 'Folders',
			primary: folders,
			secondary: message,
			style: 'block-size: 12rem',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			primary: { control: false },
			secondary: { control: false },
			onchange: { control: false },
			value: { control: 'number' },
			min: { control: 'number' },
			max: { control: 'number' },
			step: { control: 'number' },
			orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] }
		}
	});
</script>

{#snippet folders()}
	<ul class="pane-content">
		<li>Inbox</li>
		<li>Drafts</li>
		<li>Sent</li>
	</ul>
{/snippet}

{#snippet message()}
	<p class="pane-content">Lunch on Friday? The new place by the river opens at noon.</p>
{/snippet}

{#snippet subjects()}
	<ul class="pane-content">
		<li>Lunch on Friday?</li>
		<li>Quarterly report</li>
	</ul>
{/snippet}

{#snippet arabicFolders()}
	<ul class="pane-content">
		<li>البريد الوارد</li>
		<li>المسودات</li>
		<li>المرسلة</li>
	</ul>
{/snippet}

{#snippet arabicMessage()}
	<p class="pane-content">غداء يوم الجمعة؟ يفتح المطعم الجديد عند النهر ظهرًا.</p>
{/snippet}

{#snippet longMessage()}
	<div class="pane-content">
		{#each { length: 12 }, paragraph (paragraph)}
			<p>
				Paragraph {paragraph + 1}: the new place by the river opens at noon, and the menu changes
				every week with whatever the market had that morning.
			</p>
		{/each}
	</div>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusSplitter} />

<Story name="With value" args={{ value: 25 }} />

<Story name="Collapsed" args={{ value: 0 }} />

<Story
	name="Horizontal"
	args={{ orientation: 'horizontal', label: 'Message list', primary: subjects }}
/>

<Story name="Long content" args={{ value: 30, secondary: longMessage }} />

<Story
	name="Right to left"
	args={{ label: 'المجلدات', primary: arabicFolders, secondary: arabicMessage }}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<WindowSplitter {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={focusSplitter}>
	{#snippet template(args)}
		<div class="brand">
			<WindowSplitter {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={focusSplitter}>
	{#snippet template(args)}
		<div class="forced-dark">
			<WindowSplitter {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.pane-content {
		margin: 0;
		padding: var(--ui-space-3);
		color: var(--ui-color-fg);
	}

	ul.pane-content {
		padding-inline-start: var(--ui-space-8);
	}
</style>
