<script lang="ts">
	import { Accordion, type AccordionItem } from '@dan-livingston/ui';

	const questions = [
		{ value: 'shipping', label: 'كم يستغرق الشحن؟' },
		{ value: 'returns', label: 'هل يمكنني إرجاع طلب؟' }
	];

	const answers: Record<string, string> = {
		shipping: 'تُشحن الطلبات خلال يومي عمل.',
		returns: 'نعم، خلال ٣٠ يومًا من الاستلام.'
	};
</script>

<div dir="rtl" lang="ar">
	<Accordion items={questions} value={['shipping']}>
		{#snippet panel(question: AccordionItem)}
			{answers[question.value]}
		{/snippet}
	</Accordion>
</div>
