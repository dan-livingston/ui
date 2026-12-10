<script lang="ts">
	import { Accordion, type AccordionItem } from '@dan-livingston/ui';

	const plans = [
		{ value: 'monthly', label: 'Monthly' },
		{ value: 'yearly', label: 'Yearly' },
		{ value: 'lifetime', label: 'Lifetime' }
	];

	const details: Record<string, string> = {
		monthly: 'Billed every month, and cancelled at any time.',
		yearly: 'Billed once a year, at the price of ten months.',
		lifetime: 'One payment, and every future update included.'
	};
</script>

<Accordion items={plans} collapsible={false} value={['monthly']}>
	{#snippet panel(plan: AccordionItem)}
		{details[plan.value]}
	{/snippet}
</Accordion>
