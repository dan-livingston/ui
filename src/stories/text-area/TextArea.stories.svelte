<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { TextArea } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusField({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('textbox', { name: 'Message' })).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/TextArea',
		component: TextArea,
		tags: ['autodocs'],
		args: {
			label: 'Message',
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

<Story name="With value" args={{ value: 'Dear Ada,\nThanks for the notes on the engine.' }} />

<Story name="With placeholder" args={{ placeholder: 'What would you like to tell us?' }} />

<Story name="More rows" args={{ rows: 8 }} />

<Story name="Focused" args={{ value: 'Dear Ada,' }} play={focusField} />

<Story name="Disabled" args={{ value: 'Dear Ada,', disabled: true }} />

<Story
	name="With description and error"
	args={{
		value: 'Hi',
		description: 'We reply within a working day.',
		error: 'Write at least 20 characters, so we know how to help.'
	}}
/>

<Story
	name="Long content"
	args={{
		label: 'Anything else the delivery driver should know about finding your building or door',
		value: Array.from(
			{ length: 12 },
			(_, line) => `Line ${line + 1}: the entrance is round the back, past the bike racks.`
		).join('\n'),
		description: 'Gate codes, a side entrance, a dog that barks but is friendly.',
		rows: 4,
		style: 'max-inline-size: 20rem'
	}}
/>

<Story name="Right to left" args={{ label: 'الرسالة', value: 'مرحبا آدا،\nشكرا لك.' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<TextArea {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 'Dear Ada,' }} play={focusField}>
	{#snippet template(args)}
		<div class="brand">
			<TextArea {...args} />
			<TextArea label="Notes" error="Write a note." />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: 'Dear Ada,' }} play={focusField}>
	{#snippet template(args)}
		<div class="forced-dark">
			<TextArea {...args} />
			<TextArea label="Notes" description="Only your team sees these." error="Write a note." />
		</div>
	{/snippet}
</Story>
