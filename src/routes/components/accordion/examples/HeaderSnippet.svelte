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

<Accordion items={questions}>
	{#snippet header(question: AccordionItem)}
		<span class="header">
			<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
				<circle cx="8" cy="8" r="6" />
				<path d="M8 11.5v.01M6.5 6.5a1.5 1.5 0 1 1 2 1.4c-.3.1-.5.4-.5.8V9" />
			</svg>
			{question.label}
		</span>
	{/snippet}
	{#snippet panel(question: AccordionItem)}
		{answers[question.value]}
	{/snippet}
</Accordion>

<style>
	.header {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.icon {
		flex: none;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>
