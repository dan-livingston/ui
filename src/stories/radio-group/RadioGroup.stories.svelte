<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, RadioGroup, type RadioGroupOption } from '#lib';
	import preview from '../../../.storybook/preview';
	import { arabicFruits, fruits, origins } from '../fruits.js';

	/** Tabs to the group's tab stop, so it shows its focus ring. */
	async function focusRadio({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('radio', { checked: true })).toHaveFocus();
	}

	async function submitEmpty({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('button', { name: 'Order' }));
		await expect(canvas.getByRole('radiogroup')).toHaveAttribute('aria-invalid', 'true');
	}

	const { Story } = preview.meta({
		title: 'Components/RadioGroup',
		component: RadioGroup,
		tags: ['autodocs'],
		args: {
			label: 'Fruit',
			options: fruits.slice(0, 4),
			onchange: fn()
		},
		argTypes: {
			options: { control: false },
			value: { control: false },
			ref: { control: false },
			class: { control: false },
			option: { control: false },
			onchange: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: 'apricot' }} />

<Story name="Focused" args={{ value: 'apricot' }} play={focusRadio} />

<Story name="Horizontal" args={{ orientation: 'horizontal', value: 'banana' }} />

<Story
	name="Disabled options"
	args={{
		options: fruits
			.slice(0, 4)
			.map((fruit) => ({ ...fruit, disabled: fruit.value.startsWith('b') })),
		value: 'banana'
	}}
/>

<Story
	name="With option descriptions"
	args={{
		options: fruits.slice(0, 4).map((fruit) => ({
			...fruit,
			description: `Grown in ${origins[fruit.value]}.`,
			disabled: fruit.value === 'banana'
		})),
		value: 'apricot'
	}}
/>

<Story name="Disabled" args={{ value: 'apple', disabled: true }} />

<Story name="With description" args={{ description: 'Pick the fruit for your smoothie.' }} />

<Story
	name="With error"
	args={{ description: 'Pick the fruit for your smoothie.', error: 'Choose a fruit.' }}
/>

<Story
	name="Required, submitted empty"
	args={{ label: 'Fruit (required)', name: 'fruit', required: true }}
	play={submitEmpty}
>
	{#snippet template(args)}
		<form class="order" onsubmit={(event) => event.preventDefault()}>
			<RadioGroup {...args} />
			<Button type="submit">Order</Button>
		</form>
	{/snippet}
</Story>

<Story
	name="Many options, long labels"
	args={{
		options: fruits.map((fruit) => ({
			...fruit,
			label: `${fruit.label}, grown in ${origins[fruit.value]} and shipped ripe to your door`
		})),
		value: 'mango',
		style: 'max-inline-size: 20rem'
	}}
/>

{#snippet withOrigin(fruit: RadioGroupOption)}
	<span class="label">{fruit.label}</span>
	<small>{origins[fruit.value]}</small>
{/snippet}

<Story name="Custom option" args={{ option: withOrigin, value: 'cherry', options: fruits }} />

<Story
	name="Right to left"
	args={{ label: 'فاكهة', options: arabicFruits.slice(0, 4), value: 'apricot' }}
	play={focusRadio}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<RadioGroup {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 'apricot' }} play={focusRadio}>
	{#snippet template(args)}
		<div class="brand">
			<RadioGroup {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Themed error"
	args={{ description: 'Pick the fruit for your smoothie.', error: 'Choose a fruit.' }}
>
	{#snippet template(args)}
		<div class="brand">
			<RadioGroup {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: 'apricot' }} play={focusRadio}>
	{#snippet template(args)}
		<div class="forced-dark">
			<RadioGroup {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.label {
		display: block;
	}

	small {
		opacity: 0.7;
	}

	.order {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
