<!--
	A sign-up Wizard with real fields, so tests can fill, validate and submit its steps: Account holds
	a required Email field and an optional Nickname, Plan a Select required with `requiredPlan`, after a required Coupon field with `requiredCoupon`, and
	Review only text. Steps and labels default, so a server render driven from the browser, where
	props must be serializable, needs none. `copies` renders several side by side.
-->
<script lang="ts">
	import { Select, TextField, Wizard, type WizardProps, type WizardStep } from '#lib';
	import { signUpSteps } from './sign-up-steps.js';

	let {
		copies = 1,
		requiredPlan = false,
		requiredCoupon = false,
		steps = signUpSteps,
		value = $bindable(),
		previousLabel = 'Back',
		nextLabel = 'Next',
		finishLabel = 'Create account',
		completedLabel = 'completed',
		stepLabel = (position: number, count: number) => `step ${position} of ${count}`,
		...props
	}: Omit<
		WizardProps,
		| 'panel'
		| 'steps'
		| 'previousLabel'
		| 'nextLabel'
		| 'finishLabel'
		| 'completedLabel'
		| 'stepLabel'
	> & {
		steps?: WizardStep[];
		previousLabel?: string;
		nextLabel?: string;
		finishLabel?: string;
		completedLabel?: string;
		stepLabel?: WizardProps['stepLabel'];
		copies?: number;
		requiredPlan?: boolean;
		requiredCoupon?: boolean;
	} = $props();
</script>

{#snippet panel(step: WizardStep)}
	{#if step.value === 'account'}
		<TextField label="Email" name="email" type="email" required />
		<TextField label="Nickname" name="nickname" />
	{:else if step.value === 'plan'}
		{#if requiredCoupon}
			<TextField label="Coupon" name="coupon" required />
		{/if}
		<Select
			label="Plan"
			name="plan"
			required={requiredPlan}
			options={[
				{ value: 'free', label: 'Free' },
				{ value: 'pro', label: 'Pro' }
			]}
		/>
	{:else}
		<p>{step.label} panel</p>
	{/if}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Wizard
		{...props}
		{steps}
		bind:value
		{previousLabel}
		{nextLabel}
		{finishLabel}
		{completedLabel}
		{stepLabel}
		{panel}
	/>
{/each}
