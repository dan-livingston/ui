<script lang="ts">
	import { Button, FieldGroup, RadioGroup } from '@dan-livingston/ui';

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
	<FieldGroup>
		<RadioGroup
			label="Delivery (required)"
			name="delivery"
			options={deliveries}
			required
			description="Free on orders over £50."
			{error}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Order</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Ordered: {submitted ?? 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>
