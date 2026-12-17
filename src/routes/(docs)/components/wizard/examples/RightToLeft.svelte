<script lang="ts">
	import { TextField, Wizard, type WizardStep } from '@dan-livingston/ui';

	const steps = [
		{ value: 'account', label: 'الحساب' },
		{ value: 'plan', label: 'الخطة' },
		{ value: 'review', label: 'المراجعة' }
	];
</script>

<div dir="rtl" lang="ar">
	<Wizard
		{steps}
		value="plan"
		previousLabel="السابق"
		nextLabel="التالي"
		finishLabel="إنشاء الحساب"
		completedLabel="مكتملة"
		stepLabel={(position, count) => `الخطوة ${position} من ${count}`}
	>
		{#snippet panel(step: WizardStep)}
			{#if step.value === 'account'}
				<TextField label="البريد الإلكتروني" name="email" type="email" />
			{:else}
				{step.label}
			{/if}
		{/snippet}
	</Wizard>
</div>
