<script lang="ts">
	import { Button, RadioGroup } from '@dan-livingston/ui';

	const deliveries = [
		{ value: 'standard', label: 'Standard, 3 to 5 days' },
		{ value: 'express', label: 'Express, next day' },
		{ value: 'pickup', label: 'Pick up in store' }
	];

	let submitted: string | undefined = $state();
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const delivery = new FormData(event.currentTarget).get('delivery') as string;
		error = delivery === 'express' ? 'Express is sold out today' : undefined;
		submitted = error ? undefined : delivery;
	}}
>
	<RadioGroup
		label="Delivery (required)"
		name="delivery"
		options={deliveries}
		required
		description="Free on orders over £50."
		{error}
	/>
	<Button type="submit">Order</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Ordered: {submitted ?? 'nothing yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
