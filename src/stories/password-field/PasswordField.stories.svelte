<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { PasswordField } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusToggle({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await userEvent.tab();
		await expect(canvas.getAllByRole('button', { name: 'Show password' })[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/PasswordField',
		component: PasswordField,
		tags: ['autodocs'],
		args: {
			label: 'Password',
			showLabel: 'Show password',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			oninput: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: 'correct horse battery staple' }} />

<Story name="Shown" args={{ value: 'correct horse battery staple', visible: true }} />

<Story name="Focused toggle" args={{ value: 'correct horse battery staple' }} play={focusToggle} />

<Story
	name="Without show button"
	args={{ value: 'correct horse battery staple', showLabel: undefined }}
/>

<Story name="Disabled" args={{ value: 'correct horse battery staple', disabled: true }} />

<Story
	name="With description and error"
	args={{
		label: 'New password',
		autocomplete: 'new-password',
		value: 'hunter2',
		description: 'At least 12 characters.',
		error: 'That password is too short.'
	}}
/>

<Story
	name="Long content"
	args={{
		label: 'Choose a new password for your account, which you will use to sign in on every device',
		value: 'the quick brown fox jumps over the lazy dog while the kettle boils',
		visible: true,
		description: 'Use at least 12 characters. A phrase of four or more unrelated words is strong.',
		style: 'max-inline-size: 20rem'
	}}
/>

<Story
	name="Right to left"
	args={{ label: 'كلمة المرور', showLabel: 'إظهار كلمة المرور', value: 'كلمة سرية', visible: true }}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<PasswordField {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 'correct horse battery staple' }} play={focusToggle}>
	{#snippet template(args)}
		<div class="brand">
			<PasswordField {...args} />
			<PasswordField
				label="Confirm password"
				showLabel="Show confirmation"
				value="hunter2"
				visible
				error="The passwords don't match."
			/>
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ value: 'correct horse battery staple' }}
	play={focusToggle}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<PasswordField {...args} />
			<PasswordField
				label="Confirm password"
				showLabel="Show confirmation"
				value="hunter2"
				visible
				description="Type it again."
				error="The passwords don't match."
			/>
		</div>
	{/snippet}
</Story>
