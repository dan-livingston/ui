<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { SearchField } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusField({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('searchbox')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/SearchField',
		component: SearchField,
		tags: ['autodocs'],
		args: {
			label: 'Search',
			clearLabel: 'Clear search',
			onchange: fn(),
			onsearch: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			onsearch: { control: false },
			oninput: { control: false },
			onkeydown: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: 'oolong' }} />

<Story name="Label hidden" args={{ labelHidden: true, value: 'oolong' }} />

<Story name="With placeholder" args={{ placeholder: 'Teas, cups, pots' }} />

<Story name="Focused" args={{ value: 'oolong' }} play={focusField} />

<Story name="Without clear button" args={{ value: 'oolong', clearLabel: undefined }} />

<Story name="Read-only" args={{ value: 'oolong', readonly: true }} />

<Story name="Disabled" args={{ value: 'oolong', disabled: true }} />

<Story
	name="With description and error"
	args={{
		value: 'o',
		description: 'Searches every shop.',
		error: 'Enter at least two letters.'
	}}
/>

<Story
	name="Long content"
	args={{
		label: 'Search every tea, teapot, cup and accessory across all of our shops and warehouses',
		value: 'first flush darjeeling from the castleton estate, loose leaf, two hundred grams',
		description: 'Matches names, origins and tasting notes, so try a flavour as well as a name.',
		style: 'max-inline-size: 20rem'
	}}
/>

<Story name="Right to left" args={{ label: 'بحث', clearLabel: 'مسح البحث', value: 'شاي أخضر' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<SearchField {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 'oolong' }} play={focusField}>
	{#snippet template(args)}
		<div class="brand">
			<SearchField {...args} />
			<SearchField
				label="Shop"
				value="L"
				clearLabel="Clear shop"
				error="Enter at least two letters."
			/>
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: 'oolong' }} play={focusField}>
	{#snippet template(args)}
		<div class="forced-dark">
			<SearchField {...args} />
			<SearchField
				label="Shop"
				value="L"
				clearLabel="Clear shop"
				description="Searches every shop."
				error="Enter at least two letters."
			/>
		</div>
	{/snippet}
</Story>
