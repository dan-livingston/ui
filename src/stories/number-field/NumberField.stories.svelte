<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { NumberField } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusField({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('spinbutton')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/NumberField',
		component: NumberField,
		tags: ['autodocs'],
		args: {
			label: 'Quantity',
			min: 1,
			max: 9,
			decrementLabel: 'Fewer',
			incrementLabel: 'More',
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

<Story name="With value" args={{ value: 4 }} />

<Story
	name="Without buttons"
	args={{
		label: 'Year',
		min: 1900,
		max: 2100,
		value: 1984,
		decrementLabel: undefined,
		incrementLabel: undefined
	}}
/>

<Story name="At maximum" args={{ value: 9 }} />

<Story name="Focused" args={{ value: 4 }} play={focusField} />

<Story
	name="Decimal step"
	args={{ label: 'Weight (kg)', min: 0, max: 50, step: 0.5, value: 12.5 }}
/>

<Story name="Read-only" args={{ value: 4, readonly: true }} />

<Story name="Disabled" args={{ value: 4, disabled: true }} />

<Story
	name="With description and error"
	args={{
		value: 12,
		description: 'Up to nine tickets per order.',
		error: 'Choose nine tickets or fewer.'
	}}
/>

<Story
	name="Long content"
	args={{
		label: 'The number of seats to hold for the group until the end of the booking window',
		min: undefined,
		max: undefined,
		value: 123456789012,
		description: 'Held seats are released to the public when the window closes.',
		style: 'max-inline-size: 20rem'
	}}
/>

<Story
	name="Right to left"
	args={{ label: 'الكمية', value: 4, decrementLabel: 'أقل', incrementLabel: 'أكثر' }}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<NumberField {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 4 }} play={focusField}>
	{#snippet template(args)}
		<div class="brand">
			<NumberField {...args} />
			<NumberField label="Guests" value={0} min={1} error="Add at least one guest." />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: 4 }} play={focusField}>
	{#snippet template(args)}
		<div class="forced-dark">
			<NumberField {...args} />
			<NumberField
				label="Guests"
				value={0}
				min={1}
				description="Including you."
				error="Add at least one guest."
				decrementLabel="Fewer guests"
				incrementLabel="More guests"
			/>
		</div>
	{/snippet}
</Story>
