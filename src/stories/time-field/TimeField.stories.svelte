<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { TimeField } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusField({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('spinbutton')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/TimeField',
		component: TimeField,
		tags: ['autodocs'],
		args: {
			label: 'Start',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			oninput: { control: false },
			onkeydown: { control: false },
			onblur: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: '14:30' }} />

<Story name="Twenty-four-hour clock" args={{ label: 'Beginn', value: '09:15', locale: 'de' }} />

<Story name="Day period first" args={{ label: '시작', value: '14:30', locale: 'ko' }} />

<Story name="Focused" args={{ value: '14:30' }} play={focusField} />

<Story name="Read-only" args={{ value: '14:30', readonly: true }} />

<Story name="Disabled" args={{ value: '14:30', disabled: true }} />

<Story
	name="With description and error"
	args={{
		value: '20:00',
		max: '17:00',
		description: 'We open from nine to five.',
		error: 'Choose a time before five.'
	}}
/>

<Story
	name="Long content"
	args={{
		label: 'The time the venue opens its doors to guests on the evening of the event',
		value: '23:59',
		description: 'Guests arriving earlier wait in the lobby until the doors open.',
		style: 'max-inline-size: 20rem'
	}}
/>

<Story name="Right to left" args={{ label: 'البداية', value: '14:30', locale: 'ar-EG' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<TimeField {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: '14:30' }} play={focusField}>
	{#snippet template(args)}
		<div class="brand">
			<TimeField {...args} />
			<TimeField label="End" value="20:00" max="17:00" error="Choose a time before five." />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: '14:30' }} play={focusField}>
	{#snippet template(args)}
		<div class="forced-dark">
			<TimeField {...args} />
			<TimeField
				label="End"
				value="20:00"
				max="17:00"
				description="We close at five."
				error="Choose a time before five."
			/>
		</div>
	{/snippet}
</Story>
