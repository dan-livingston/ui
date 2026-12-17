<script lang="ts">
	import { Wizard, type WizardStep } from '@dan-livingston/ui';

	const steps = [
		{ value: 'account', label: 'Account' },
		{ value: 'plan', label: 'Plan' },
		{ value: 'review', label: 'Review' }
	];
</script>

<div class="brand">
	<Wizard
		{steps}
		value="plan"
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
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
	}
</style>
