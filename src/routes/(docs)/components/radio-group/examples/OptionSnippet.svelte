<script lang="ts">
	import { RadioGroup, type RadioGroupOption } from '@dan-livingston/ui';

	const plans = [
		{ value: 'free', label: 'Free' },
		{ value: 'pro', label: 'Pro' },
		{ value: 'team', label: 'Team' }
	];

	const prices: Record<string, string> = {
		free: '£0',
		pro: '£8 a month',
		team: '£20 a month'
	};
</script>

<RadioGroup label="Plan" options={plans} value="pro">
	{#snippet option(plan: RadioGroupOption)}
		<span class="plan">
			{plan.label}
			<small>{prices[plan.value]}</small>
		</span>
	{/snippet}
</RadioGroup>

<style>
	.plan {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
	}

	small {
		color: var(--ui-color-fg-muted);
	}
</style>
