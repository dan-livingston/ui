<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Disclosure } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusButton({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('button')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Disclosure',
		component: Disclosure,
		tags: ['autodocs'],
		args: {
			summary: shipping,
			children: shippingDetails,
			onopenchange: fn()
		},
		argTypes: {
			summary: { control: false },
			children: { control: false },
			ref: { control: false },
			class: { control: false },
			onclick: { control: false },
			onopenchange: { control: false },
			open: { control: 'boolean' }
		}
	});
</script>

{#snippet shipping()}
	Shipping
{/snippet}

{#snippet shippingDetails()}
	Orders ship within two working days, and arrive three to five days later.
{/snippet}

{#snippet withIcon()}
	<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
		<path d="M2 4h8v7H2zM10 7h3l1 2v2h-4" />
	</svg>
	Shipping
{/snippet}

{#snippet richDetails()}
	<p>Orders ship within two working days.</p>
	<a href="#delivery">Delivery options</a>
{/snippet}

{#snippet longSummary()}
	Where do you ship to, how long does delivery take, and what happens if a parcel goes missing?
{/snippet}

{#snippet longDetails()}
	{#each { length: 6 }, paragraph (paragraph)}
		<p>
			We ship to every country we can reach by post. Delivery within the country takes three to five
			working days; elsewhere it takes up to three weeks. A parcel that hasn't arrived after six
			weeks is replaced at no cost.
		</p>
	{/each}
{/snippet}

{#snippet arabicSummary()}
	الشحن
{/snippet}

{#snippet arabicDetails()}
	تُشحن الطلبات خلال يومَي عمل.
{/snippet}

<Story name="Default" />

<Story name="Open" args={{ open: true }} />

<Story name="Focused" play={focusButton} />

<Story name="Disabled" args={{ disabled: true }} />

<Story
	name="Summary with an icon"
	args={{ summary: withIcon, children: richDetails, open: true }}
/>

<Story
	name="Long content"
	args={{
		summary: longSummary,
		children: longDetails,
		open: true,
		style: 'max-inline-size: 20rem'
	}}
/>

<Story name="Right to left" args={{ summary: arabicSummary, children: arabicDetails, open: true }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Disclosure {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={focusButton}>
	{#snippet template(args)}
		<div class="brand">
			<Disclosure {...args} />
			<Disclosure {...args} open={true} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<Disclosure {...args} />
			<Disclosure {...args} open={true} />
		</div>
	{/snippet}
</Story>

<style>
	/* The themes themselves are in src/stories/themes.css. */
	.brand,
	.forced-dark {
		display: grid;
		gap: var(--ui-space-2);
	}
</style>
