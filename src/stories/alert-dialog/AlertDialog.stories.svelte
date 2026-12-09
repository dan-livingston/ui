<script module lang="ts">
	import { fn } from 'storybook/test';
	import { AlertDialog, Button } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/AlertDialog',
		component: AlertDialog,
		tags: ['autodocs'],
		// Each story's modal makes everything outside it inert, so on the docs page each gets its own frame.
		parameters: { docs: { story: { inline: false, height: '20rem' } } },
		args: {
			heading: deleteHeading,
			description: '“Quarterly report.pdf” will be deleted for everyone it’s shared with.',
			cancelLabel: 'Cancel',
			actions: deleteAction,
			open: true,
			onopenchange: fn()
		},
		argTypes: {
			heading: { control: false },
			actions: { control: false },
			ref: { control: false },
			class: { control: false },
			onclose: { control: false },
			onkeydown: { control: false },
			onopenchange: { control: false },
			open: { control: 'boolean' },
			description: { control: 'text' },
			cancelLabel: { control: 'text' }
		}
	});
</script>

{#snippet deleteHeading()}
	Delete file
{/snippet}

{#snippet deleteAction()}
	<Button>Delete</Button>
{/snippet}

{#snippet manyActions()}
	<Button>Save as draft</Button>
	<Button>Discard changes</Button>
	<Button>Save and publish</Button>
{/snippet}

{#snippet sessionHeading()}
	Session expired
{/snippet}

{#snippet arabicHeading()}
	حذف الملف
{/snippet}

{#snippet arabicAction()}
	<Button>حذف</Button>
{/snippet}

<Story name="Default" />

<Story
	name="Acknowledgement only"
	args={{
		heading: sessionHeading,
		description: 'You were signed out after 30 minutes without activity.',
		cancelLabel: 'OK',
		actions: undefined
	}}
/>

<Story
	name="Many actions"
	args={{
		description: 'You have unsaved changes to “Quarterly report”. What should happen to them?',
		actions: manyActions
	}}
/>

<Story
	name="Right to left"
	args={{
		heading: arabicHeading,
		description: 'سيُحذف الملف نهائيًا.',
		cancelLabel: 'إلغاء',
		actions: arabicAction
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<AlertDialog {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			<AlertDialog {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<AlertDialog {...args} />
		</div>
	{/snippet}
</Story>
