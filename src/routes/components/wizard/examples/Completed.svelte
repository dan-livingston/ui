<script lang="ts">
	import { Wizard, type WizardStep } from '@dan-livingston/ui';

	const steps = [
		{ value: 'account', label: 'Account' },
		{ value: 'plan', label: 'Plan' },
		{ value: 'review', label: 'Review' }
	];

	let value = $state('review');
</script>

<Wizard
	{steps}
	bind:value
	previousLabel="Back"
	nextLabel="Next"
	finishLabel="Create account"
	completedLabel="completed"
	stepLabel={(position, count) => `step ${position} of ${count}`}
>
	{#snippet panel(step: WizardStep)}
		The {step.label.toLowerCase()} step.
	{/snippet}
</Wizard>
