<script lang="ts">
	import { Button, Listbox } from '@dan-livingston/ui';

	const toppings = [
		{ value: 'cheese', label: 'Cheese' },
		{ value: 'mushrooms', label: 'Mushrooms' },
		{ value: 'olives', label: 'Olives' },
		{ value: 'peppers', label: 'Peppers' },
		{ value: 'anchovies', label: 'Anchovies' }
	];

	let submitted: string[] = $state([]);
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const chosen = new FormData(event.currentTarget).getAll('topping') as string[];
		error = chosen.length > 3 ? 'Choose up to three toppings' : undefined;
		submitted = error ? [] : chosen;
	}}
>
	<Listbox
		label="Toppings (required)"
		name="topping"
		options={toppings}
		multiple
		required
		description="Up to three, at no extra cost."
		{error}
	/>
	<Button type="submit">Order</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Ordered: {submitted.join(', ') || 'nothing yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
