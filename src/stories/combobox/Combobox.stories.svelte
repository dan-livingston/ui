<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Combobox, type ComboboxFilter, type ComboboxOption } from '#lib';
	import preview from '../../../.storybook/preview';

	const fruits: ComboboxOption[] = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'grape', label: 'Grape' },
		{ value: 'mango', label: 'Mango' }
	];

	const arabicFruits: ComboboxOption[] = [
		{ value: 'apple', label: 'تفاح' },
		{ value: 'apricot', label: 'مشمش' },
		{ value: 'banana', label: 'موز' },
		{ value: 'blueberry', label: 'توت أزرق' },
		{ value: 'cherry', label: 'كرز' },
		{ value: 'grape', label: 'عنب' },
		{ value: 'mango', label: 'مانجو' }
	];

	const timeZones: ComboboxOption[] = Intl.supportedValuesOf('timeZone').map((zone) => ({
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

	const startsWith: ComboboxFilter = (option, query) => option.label.startsWith(query);

	async function search({ canvas, userEvent }: StoryContext, query?: string) {
		const input = canvas.getByRole('combobox');
		await userEvent.click(input);
		if (query) await userEvent.type(input, query);
	}

	async function openList(context: StoryContext, query?: string) {
		await search(context, query);
		await expect(context.canvas.getByRole('listbox')).toBeVisible();
	}

	async function showEmpty(context: StoryContext) {
		await search(context, 'kiwi');
		await expect(context.canvas.getByRole('status')).toHaveTextContent('kiwi');
	}

	const { Story } = preview.meta({
		title: 'Components/Combobox',
		component: Combobox,
		tags: ['autodocs'],
		args: {
			label: 'Fruit',
			options: fruits,
			placeholder: 'Search fruit…',
			onchange: fn()
		},
		argTypes: {
			options: { control: false },
			filter: { control: false },
			ref: { control: false },
			class: { control: false },
			option: { control: false },
			empty: { control: false },
			onchange: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: 'cherry' }} />

<Story
	name="Open"
	args={{ value: 'cherry' }}
	play={async (context) => {
		await openList(context);
		await expect(context.canvas.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
	}}
/>

<Story
	name="Disabled options"
	args={{
		options: fruits.map((fruit) => ({ ...fruit, disabled: fruit.value.startsWith('b') }))
	}}
	play={(context) => openList(context)}
/>

<Story name="Disabled" args={{ value: 'mango', disabled: true }} />

<Story name="With description" args={{ description: 'Pick the fruit for your smoothie.' }} />

<Story
	name="With error"
	args={{ description: 'Pick the fruit for your smoothie.', error: 'Choose a fruit.' }}
/>

<Story name="Full width" args={{ style: 'display: grid; inline-size: 100%' }} />

<Story name="Required" args={{ label: 'Fruit (required)', required: true }} />

<Story
	name="Many options"
	args={{ label: 'Time zone', options: timeZones, placeholder: '' }}
	play={(context) => openList(context)}
/>

<Story
	name="Starts-with filter"
	args={{ filter: startsWith }}
	play={(context) => openList(context, 'B')}
/>

<Story name="Custom option" play={(context) => openList(context)}>
	{#snippet template(args)}
		<Combobox {...args}>
			{#snippet option(fruit: ComboboxOption)}
				<span class="label">{fruit.label}</span>
				<small>{origins[fruit.value]}</small>
			{/snippet}
		</Combobox>
	{/snippet}
</Story>

{#snippet noMatches(query: string)}
	No fruit matches “{query}”.
{/snippet}

<Story name="Empty state" play={showEmpty}>
	{#snippet template(args)}
		<Combobox {...args} empty={noMatches} />
	{/snippet}
</Story>

<Story name="Inside a clipped container" play={(context) => openList(context)}>
	{#snippet template(args)}
		<div class="clipped">
			<Combobox {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Near the bottom of the viewport" play={(context) => openList(context)}>
	{#snippet template(args)}
		<div class="bottom">
			<Combobox {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Right to left"
	args={{ label: 'فاكهة', options: arabicFruits, placeholder: 'ابحث عن فاكهة…', value: 'cherry' }}
	play={(context) => openList(context)}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Combobox {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={(context) => openList(context)}>
	{#snippet template(args)}
		<div class="brand">
			<Combobox {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed empty state" play={showEmpty}>
	{#snippet template(args)}
		<div class="brand">
			<Combobox {...args} empty={noMatches} />
		</div>
	{/snippet}
</Story>

<Story
	name="Themed error"
	args={{ description: 'Pick the fruit for your smoothie.', error: 'Choose a fruit.' }}
>
	{#snippet template(args)}
		<div class="brand">
			<Combobox {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={(context) => openList(context)}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Combobox {...args} />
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

	.clipped {
		block-size: 5rem;
		overflow: hidden;
	}

	.bottom {
		display: grid;
		align-content: end;
		block-size: calc(100vh - 2rem);
	}

	/*
		A subtree theme: tokens overridden on a wrapper apply to every component inside it. Color
		overrides use light-dark(), so the theme holds in both color schemes.
	*/
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
		--ui-radius-sm: 8px;

		padding-block-end: 18rem;
	}

	/* A dark subtree on a light page, with the background the docs tell consumers to give it. */
	.forced-dark {
		color-scheme: dark;
		background: var(--ui-color-bg);
		padding-inline: 1.5rem;
		padding-block: 1.5rem 18rem;
	}
</style>
