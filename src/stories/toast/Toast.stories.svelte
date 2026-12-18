<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, Toast, type ToastItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Toast',
		component: Toast,
		tags: ['autodocs'],
		// Each story's toasts sit in the viewport's corner, so on the docs page each gets its own frame.
		parameters: { docs: { story: { inline: false, height: '16rem' } } },
		args: {
			label: 'Notifications',
			dismissLabel: 'Dismiss',
			// Infinite, so the toasts stay for axe and for whoever is looking at the story.
			duration: Infinity,
			toasts: [
				{ id: 'saved', message: 'Draft saved.' },
				{ id: 'sent', message: 'Message sent to Ana.' }
			],
			ondismiss: fn()
		},
		argTypes: {
			toasts: { control: false },
			toast: { control: false },
			ref: { control: false },
			class: { control: false },
			ondismiss: { control: false },
			onkeydown: { control: false },
			onfocusin: { control: false },
			onfocusout: { control: false },
			onpointerenter: { control: false },
			onpointerleave: { control: false },
			label: { control: 'text' },
			dismissLabel: { control: 'text' },
			duration: { control: 'number' }
		}
	});

	/** Moves focus to the toasts with F8, then Tabs to the first focusable element in them. */
	async function focusFirstToast({ canvas, userEvent }: StoryContext) {
		await userEvent.keyboard('{F8}');
		await userEvent.tab();
		await expect(canvas.getAllByRole('button')[0]).toHaveFocus();
	}

	const many: ToastItem[] = Array.from({ length: 6 }, (_, index) => ({
		id: `upload-${index}`,
		message: `photo-${index + 1}.jpg uploaded.`
	}));
</script>

{#snippet undo(item: ToastItem, dismiss: () => void)}
	<span class="with-action">
		{item.message}
		<Button onclick={dismiss}>Undo</Button>
	</span>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusFirstToast} />

<Story
	name="Variants"
	args={{
		toasts: [
			{ id: 'saved', message: 'Draft saved.', variant: 'neutral' },
			{ id: 'paid', message: 'Payment received.', variant: 'success' },
			{ id: 'storage', message: 'Storage is almost full.', variant: 'warning' },
			{ id: 'upload', message: 'Upload failed: the file is over 10 MB.', variant: 'danger' }
		]
	}}
	parameters={{ docs: { story: { height: '20rem' } } }}
/>

<Story
	name="Custom content"
	args={{ toasts: [{ id: 'archived', message: 'Conversation archived.' }], toast: undo }}
	play={focusFirstToast}
/>

<Story
	name="Long message"
	args={{
		toasts: [
			{
				id: 'offline',
				message:
					'You’re offline. Your changes are kept in this browser and will be saved once you’re back online.'
			}
		]
	}}
/>

<Story
	name="Many toasts"
	args={{ toasts: many }}
	parameters={{ docs: { story: { height: '28rem' } } }}
/>

<Story
	name="Right to left"
	args={{
		label: 'الإشعارات',
		dismissLabel: 'إغلاق',
		toasts: [
			{ id: 'saved', message: 'تم حفظ المسودة.', variant: 'success' },
			{ id: 'sent', message: 'تم إرسال الرسالة.' }
		]
	}}
	play={focusFirstToast}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Toast {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={focusFirstToast}>
	{#snippet template(args)}
		<div class="brand">
			<Toast {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={focusFirstToast}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Toast {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.with-action {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
	}
</style>
