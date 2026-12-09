<script module lang="ts">
	import { fn } from 'storybook/test';
	import { Button, Dialog } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Dialog',
		component: Dialog,
		tags: ['autodocs'],
		// Each story's modal makes everything outside it inert, so on the docs page each gets its own frame.
		parameters: { docs: { story: { inline: false, height: '28rem' } } },
		args: {
			heading: deleteHeading,
			children: deleteContent,
			open: true,
			onopenchange: fn()
		},
		argTypes: {
			heading: { control: false },
			children: { control: false },
			ref: { control: false },
			class: { control: false },
			onclose: { control: false },
			onkeydown: { control: false },
			onopenchange: { control: false },
			open: { control: 'boolean' },
			description: { control: 'text' },
			closeLabel: { control: 'text' }
		}
	});
</script>

{#snippet deleteHeading()}
	Delete file
{/snippet}

{#snippet deleteContent()}
	<p>“Quarterly report.pdf” will be deleted for everyone it’s shared with.</p>
	<div class="actions">
		<Button>Cancel</Button>
		<Button>Delete</Button>
	</div>
{/snippet}

{#snippet termsHeading()}
	Terms of service
{/snippet}

{#snippet longContent()}
	{#each { length: 12 }, paragraph (paragraph)}
		<p>
			By using the service you agree to these terms. We may change them from time to time, and will
			tell you before a change takes effect. You can close your account at any time.
		</p>
	{/each}
	<Button>Accept</Button>
{/snippet}

{#snippet arabicHeading()}
	حذف الملف
{/snippet}

{#snippet arabicContent()}
	<p>سيُحذف الملف نهائيًا.</p>
	<div class="actions">
		<Button>إلغاء</Button>
		<Button>حذف</Button>
	</div>
{/snippet}

<Story name="Default" />

<Story name="With a description" args={{ description: 'This can’t be undone.' }} />

<Story name="With a close button" args={{ closeLabel: 'Close' }} />

<Story
	name="Long content"
	args={{ heading: termsHeading, children: longContent, closeLabel: 'Close' }}
/>

<Story
	name="Right to left"
	args={{ heading: arabicHeading, children: arabicContent, closeLabel: 'إغلاق' }}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Dialog {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ description: 'This can’t be undone.', closeLabel: 'Close' }}>
	{#snippet template(args)}
		<div class="brand">
			<Dialog {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ description: 'This can’t be undone.', closeLabel: 'Close' }}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<Dialog {...args} />
		</div>
	{/snippet}
</Story>

<style>
	/* The themes themselves are in src/stories/themes.css. */
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--ui-space-2);
	}
</style>
