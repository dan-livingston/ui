<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, Select, type SelectOption } from '#lib';
	import preview from '../../../.storybook/preview';

	const fruits: SelectOption[] = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'grape', label: 'Grape' },
		{ value: 'mango', label: 'Mango' }
	];

	const arabicFruits: SelectOption[] = [
		{ value: 'apple', label: 'تفاح' },
		{ value: 'apricot', label: 'مشمش' },
		{ value: 'banana', label: 'موز' },
		{ value: 'blueberry', label: 'توت أزرق' },
		{ value: 'cherry', label: 'كرز' },
		{ value: 'grape', label: 'عنب' },
		{ value: 'mango', label: 'مانجو' }
	];

	const timeZones: SelectOption[] = Intl.supportedValuesOf('timeZone').map((zone) => ({
		value: zone,
		label: zone.replaceAll('_', ' ')
	}));

	const origins: Record<string, string> = {
		apple: 'Central Asia',
		apricot: 'Armenia',
		banana: 'Southeast Asia',
		blueberry: 'North America',
		cherry: 'Anatolia',
		grape: 'Near East',
		mango: 'South Asia'
	};

	async function openList({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('combobox'));
		await expect(canvas.getByRole('listbox')).toBeVisible();
	}

	async function submitEmpty({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('button', { name: 'Order' }));
		await expect(canvas.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');
	}

	const { Story } = preview.meta({
		title: 'Components/Select',
		component: Select,
		tags: ['autodocs'],
		args: {
			label: 'Fruit',
			options: fruits,
			placeholder: 'Choose a fruit',
			onchange: fn()
		},
		argTypes: {
			options: { control: false },
			ref: { control: false },
			class: { control: false },
			option: { control: false },
			onchange: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: 'cherry' }} />

<Story name="Without placeholder" args={{ placeholder: undefined }} />

<Story name="Open" args={{ value: 'cherry' }} play={openList} />

<Story
	name="Disabled options"
	args={{
		options: fruits.map((fruit) => ({ ...fruit, disabled: fruit.value.startsWith('b') }))
	}}
	play={openList}
/>

<Story name="Disabled" args={{ value: 'mango', disabled: true }} />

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
			<Select {...args} />
			<Button type="submit">Order</Button>
		</form>
	{/snippet}
</Story>

<Story name="Many options" args={{ label: 'Time zone', options: timeZones }} play={openList} />

{#snippet withOrigin(fruit: SelectOption)}
	<span class="label">{fruit.label}</span>
	<small>{origins[fruit.value]}</small>
{/snippet}

<Story name="Custom option" args={{ option: withOrigin }} play={openList} />

<Story name="Inside a clipped container" play={openList}>
	{#snippet template(args)}
		<div class="clipped">
			<Select {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Near the bottom of the viewport" play={openList}>
	{#snippet template(args)}
		<div class="bottom">
			<Select {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Right to left"
	args={{ label: 'فاكهة', options: arabicFruits, placeholder: 'اختر فاكهة', value: 'cherry' }}
	play={openList}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Select {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={openList}>
	{#snippet template(args)}
		<div class="brand">
			<Select {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Themed error"
	args={{ description: 'Pick the fruit for your smoothie.', error: 'Choose a fruit.' }}
>
	{#snippet template(args)}
		<div class="brand">
			<Select {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={openList}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Select {...args} />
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

	.clipped {
		block-size: 5rem;
		overflow: hidden;
	}

	.bottom {
		display: grid;
		align-content: end;
		block-size: calc(100vh - 2rem);
	}

	/* Room below for the open list; the themes themselves are in src/stories/themes.css. */
	.brand {
		padding-block-end: 18rem;
	}

	/* Room below for the open list. */
	.forced-dark {
		padding-block-end: 18rem;
	}
</style>
