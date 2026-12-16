<script lang="ts">
	import { Accordion, type AccordionItem } from '@dan-livingston/ui';

	const questions = [
		{ value: 'shipping', label: 'How long does shipping take?' },
		{ value: 'returns', label: 'Can I return an order?' },
		{ value: 'warranty', label: 'Is there a warranty?' }
	];

	const answers: Record<string, string> = {
		shipping: 'Orders ship within two working days, and arrive three to five days later.',
		returns: 'Yes, within 30 days of delivery, as long as the item is unused.',
		warranty: 'Every product carries a two-year warranty against defects.'
	};

	const items = questions.map((question) => ({
		...question,
		disabled: question.value === 'returns'
	}));
</script>

<Accordion {items}>
	{#snippet panel(question: AccordionItem)}
		{answers[question.value]}
	{/snippet}
</Accordion>
