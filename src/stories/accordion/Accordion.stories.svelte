<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Accordion, type AccordionItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const questions: AccordionItem[] = [
		{ value: 'shipping', label: 'How long does shipping take?' },
		{ value: 'returns', label: 'Can I return an order?' },
		{ value: 'warranty', label: 'Is there a warranty?' }
	];

	const answers: Record<string, string> = {
		shipping: 'Orders ship within two working days, and arrive three to five days later.',
		returns: 'Yes, within 30 days of delivery, as long as the item is unused.',
		warranty: 'Every product carries a two-year warranty against defects.',
		payment: 'We take every major card, and bank transfers for business accounts.',
		tracking: 'Each order gets a tracking link by email as soon as it ships.',
		gifts: 'Add a gift note at checkout, and we leave the receipt out of the parcel.',
		stock: 'Sold-out items are usually back within a month; sign up to hear when.',
		account: 'Close your account from its settings page, and we erase your data.'
	};

	const manyQuestions: AccordionItem[] = [
		...questions,
		{ value: 'payment', label: 'Which payment methods do you take?' },
		{ value: 'tracking', label: 'How do I track my order?' },
		{ value: 'gifts', label: 'Can I send an order as a gift?' },
		{ value: 'stock', label: 'When will a sold-out item be back?' },
		{ value: 'account', label: 'How do I close my account?' }
	];

	const arabicQuestions: AccordionItem[] = [
		{ value: 'shipping', label: 'كم يستغرق الشحن؟' },
		{ value: 'returns', label: 'هل يمكنني إرجاع طلب؟' },
		{ value: 'warranty', label: 'هل يوجد ضمان؟' }
	];

	async function focusHeader({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('button')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Accordion',
		component: Accordion,
		tags: ['autodocs'],
		args: {
			items: questions,
			panel: answer,
			onchange: fn()
		},
		argTypes: {
			items: { control: false },
			value: { control: false },
			header: { control: false },
			panel: { control: false },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			multiple: { control: 'boolean' },
			collapsible: { control: 'boolean' },
			headingLevel: { control: 'select', options: [1, 2, 3, 4, 5, 6] }
		}
	});
</script>

{#snippet answer(question: AccordionItem)}
	<p>{answers[question.value]}</p>
{/snippet}

{#snippet arabicAnswer(question: AccordionItem)}
	<p lang="en">{answers[question.value]}</p>
{/snippet}

{#snippet withIcon(question: AccordionItem)}
	<span class="header">
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="8" cy="8" r="6" />
		</svg>
		{question.label}
	</span>
{/snippet}

{#snippet richAnswer(question: AccordionItem)}
	<p>{answers[question.value]}</p>
	<a href="#{question.value}">Read more</a>
{/snippet}

<Story name="Default" />

<Story name="Expanded" args={{ value: ['returns'] }} />

<Story name="Focused" play={focusHeader} />

<Story name="Multiple" args={{ multiple: true, value: ['shipping', 'warranty'] }} />

<Story name="Not collapsible" args={{ collapsible: false, value: ['shipping'] }} />

<Story
	name="Disabled item"
	args={{
		items: questions.map((question) => ({ ...question, disabled: question.value === 'returns' }))
	}}
/>

<Story name="Header snippet" args={{ header: withIcon, panel: richAnswer, value: ['shipping'] }} />

<Story
	name="Many items"
	args={{
		items: manyQuestions,
		multiple: true,
		value: ['shipping', 'account'],
		style: 'max-inline-size: 20rem'
	}}
/>

<Story
	name="Right to left"
	args={{ items: arabicQuestions, panel: arabicAnswer, value: ['shipping'] }}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Accordion {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: ['shipping'] }} play={focusHeader}>
	{#snippet template(args)}
		<div class="brand">
			<Accordion {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: ['shipping'] }} play={focusHeader}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Accordion {...args} />
		</div>
	{/snippet}
</Story>

<style>
	p {
		margin: 0;
	}

	.header {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}
</style>
