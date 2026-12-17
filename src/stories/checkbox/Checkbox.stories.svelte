<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Checkbox } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusCheckbox({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('checkbox')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Checkbox',
		component: Checkbox,
		tags: ['autodocs'],
		args: {
			label: 'Subscribe to the newsletter',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			onchange: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="Checked" args={{ checked: true }} />

<Story name="Mixed" args={{ label: 'All condiments', indeterminate: true }} />

<Story name="Label hidden" args={{ labelHidden: true, checked: true }} />

<Story name="Focused" play={focusCheckbox} />

<Story name="Disabled" args={{ disabled: true }} />

<Story name="Disabled and checked" args={{ disabled: true, checked: true }} />

<Story
	name="With description and error"
	args={{ description: 'Sent once a month.', error: 'Subscribe to get the beta invite.' }}
/>

<Story
	name="Long label"
	args={{
		label: 'I have read the terms of service and the privacy policy, and I accept them both',
		style: 'max-inline-size: 16rem'
	}}
/>

<Story name="Right to left" args={{ label: 'اشترك في النشرة', checked: true }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Checkbox {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ checked: true }} play={focusCheckbox}>
	{#snippet template(args)}
		<div class="brand">
			<Checkbox {...args} />
			<Checkbox label="All condiments" indeterminate />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ checked: true }} play={focusCheckbox}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Checkbox {...args} />
			<Checkbox label="All condiments" indeterminate />
		</div>
	{/snippet}
</Story>
