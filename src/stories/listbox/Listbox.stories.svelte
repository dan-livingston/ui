<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, Listbox, type ListboxOption } from '#lib';
	import preview from '../../../.storybook/preview';
	import { arabicFruits, fruits, origins, timeZones } from '../fruits.js';

	/** Tabs into the list, so the focused option shows its highlight. */
	async function focusList({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('listbox')).toHaveFocus();
	}

	async function submitEmpty({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('button', { name: 'Order' }));
		await expect(canvas.getByRole('listbox')).toHaveAttribute('aria-invalid', 'true');
	}

	const { Story } = preview.meta({
		title: 'Components/Listbox',
		component: Listbox,
		tags: ['autodocs'],
		args: {
			label: 'Fruit',
			options: fruits,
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

<Story name="With value" args={{ value: ['cherry'] }} />

<Story name="Focused" args={{ value: ['cherry'] }} play={focusList} />

<Story name="Multiple" args={{ multiple: true, value: ['apricot', 'cherry', 'mango'] }} />

<Story
	name="Multiple, focused"
	args={{ multiple: true, value: ['apricot', 'cherry'] }}
	play={focusList}
/>

<Story
	name="Disabled options"
	args={{
		options: fruits.map((fruit) => ({ ...fruit, disabled: fruit.value.startsWith('b') })),
		value: ['banana']
	}}
	play={focusList}
/>

<Story name="Disabled" args={{ value: ['mango'], disabled: true }} />

<Story name="With description" args={{ description: 'Pick the fruit for your smoothie.' }} />

<Story
	name="With error"
	args={{ description: 'Pick the fruit for your smoothie.', error: 'Choose a fruit.' }}
/>

<Story name="Full width" args={{ style: 'display: grid; inline-size: 100%' }} />

<Story
	name="Required, submitted empty"
	args={{ label: 'Fruit (required)', name: 'fruit', required: true }}
	play={submitEmpty}
>
	{#snippet template(args)}
		<form class="order" onsubmit={(event) => event.preventDefault()}>
			<Listbox {...args} />
			<Button type="submit">Order</Button>
		</form>
	{/snippet}
</Story>

<Story
	name="Many options"
	args={{ label: 'Time zone', options: timeZones, value: ['Europe/London'] }}
	play={focusList}
/>

{#snippet withOrigin(fruit: ListboxOption)}
	<span class="label">{fruit.label}</span>
	<small>{origins[fruit.value]}</small>
{/snippet}

<Story name="Custom option" args={{ option: withOrigin, value: ['cherry'] }} />

<Story
	name="Right to left"
	args={{ label: 'فاكهة', options: arabicFruits, multiple: true, value: ['apple', 'cherry'] }}
	play={focusList}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Listbox {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ multiple: true, value: ['apricot', 'cherry'] }} play={focusList}>
	{#snippet template(args)}
		<div class="brand">
			<Listbox {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Themed error"
	args={{ description: 'Pick the fruit for your smoothie.', error: 'Choose a fruit.' }}
>
	{#snippet template(args)}
		<div class="brand">
			<Listbox {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ multiple: true, value: ['apricot'] }} play={focusList}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Listbox {...args} />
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
