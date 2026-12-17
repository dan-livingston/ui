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
</script>

<div class="brand">
	<Accordion items={questions}>
		{#snippet panel(question: AccordionItem)}
			{answers[question.value]}
		{/snippet}
	</Accordion>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(60% 0.08 165), oklch(58% 0.08 165));
	}
</style>
