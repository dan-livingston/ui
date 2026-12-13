<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { TextField } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusField({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('textbox')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/TextField',
		component: TextField,
		tags: ['autodocs'],
		args: {
			label: 'Email',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			oninput: { control: false },
			type: {
				control: 'select',
				options: ['text', 'email', 'password', 'search', 'tel', 'url']
			}
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: 'ada@example.com' }} />

<Story name="With placeholder" args={{ placeholder: 'you@example.com' }} />

<Story name="Focused" args={{ value: 'ada@example.com' }} play={focusField} />

<Story name="Password" args={{ label: 'Password', type: 'password', value: 'correct horse' }} />

<Story name="Disabled" args={{ value: 'ada@example.com', disabled: true }} />

<Story
	name="With description and error"
	args={{
		value: 'ada@',
		description: 'We never share your address.',
		error: 'Enter an email address, such as ada@example.com.'
	}}
/>

<Story
	name="Long content"
	args={{
		label: 'The email address we should send receipts, invoices and account notices to',
		value: 'accounts-payable.department.long-name@subsidiary.example.com',
		description: 'Use a shared mailbox, so receipts still arrive when someone leaves the team.',
		style: 'max-inline-size: 20rem'
	}}
/>

<Story name="Right to left" args={{ label: 'البريد الإلكتروني', value: 'ada@example.com' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<TextField {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 'ada@example.com' }} play={focusField}>
	{#snippet template(args)}
		<div class="brand">
			<TextField {...args} />
			<TextField label="Name" error="Enter your name." />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: 'ada@example.com' }} play={focusField}>
	{#snippet template(args)}
		<div class="forced-dark">
			<TextField {...args} />
			<TextField label="Name" description="As it appears on your card." error="Enter your name." />
		</div>
	{/snippet}
</Story>
