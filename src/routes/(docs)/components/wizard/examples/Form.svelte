<script lang="ts">
	import { Select, TextField, Wizard, type WizardStep } from '@dan-livingston/ui';

	const steps = [
		{ value: 'account', label: 'Account' },
		{ value: 'plan', label: 'Plan' },
		{ value: 'review', label: 'Review' }
	];

	const plans = [
		{ value: 'free', label: 'Free' },
		{ value: 'pro', label: 'Pro' }
	];

	let submitted = $state('');

	function onsubmit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const { email, plan } = Object.fromEntries(new FormData(event.currentTarget));
		submitted = `${email as string} on the ${plan as string} plan`;
	}
</script>

<form {onsubmit}>
	<Wizard
		{steps}
		previousLabel="Back"
		nextLabel="Next"
		finishLabel="Create account"
		completedLabel="completed"
		stepLabel={(position, count) => `step ${position} of ${count}`}
	>
		{#snippet panel(step: WizardStep)}
			{#if step.value === 'account'}
				<TextField label="Email" name="email" type="email" required />
				<TextField label="Name" name="name" required />
			{:else if step.value === 'plan'}
				<Select label="Plan" name="plan" options={plans} required />
			{:else}
				Check your details, then create your account.
			{/if}
		{/snippet}
	</Wizard>
</form>

{#if submitted}
	<p>Created an account for {submitted}.</p>
{/if}
