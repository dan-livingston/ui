<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { OtpField } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusField({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('textbox')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/OtpField',
		component: OtpField,
		tags: ['autodocs'],
		args: {
			label: 'Verification code',
			onchange: fn(),
			oncomplete: fn()
		},
		argTypes: {
			characters: { control: 'inline-radio', options: ['numeric', 'alphanumeric'] },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			oncomplete: { control: false },
			oninput: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: '4829' }} />

<Story name="Full" args={{ value: '482913' }} />

<Story name="Focused" args={{ value: '48' }} play={focusField} />

<Story
	name="Alphanumeric"
	args={{ label: 'Backup code', characters: 'alphanumeric', length: 8, value: 'aB3x' }}
/>

<Story name="Disabled" args={{ value: '4829', disabled: true }} />

<Story
	name="With description and error"
	args={{
		value: '482913',
		description: 'We texted a 6-digit code to your phone.',
		error: 'That code has expired. Ask for a new one.'
	}}
/>

<Story
	name="Long content"
	args={{
		label: 'Enter the recovery code printed on the card that came with your security key',
		characters: 'alphanumeric',
		length: 12,
		value: 'K7QM2XWP9RTD',
		description: 'Letters and digits, in the order printed, without the dashes between groups.'
	}}
/>

<Story name="Right to left" args={{ label: 'رمز التحقق', value: '4829' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<OtpField {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: '48' }} play={focusField}>
	{#snippet template(args)}
		<div class="brand">
			<OtpField {...args} />
			<OtpField label="Backup code" error="That code has been used." />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: '48' }} play={focusField}>
	{#snippet template(args)}
		<div class="forced-dark">
			<OtpField {...args} />
			<OtpField
				label="Backup code"
				description="From the list you saved."
				error="That code has been used."
			/>
		</div>
	{/snippet}
</Story>
