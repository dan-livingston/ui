<script lang="ts">
	import { Button, FieldGroup, Listbox } from '@dan-livingston/ui';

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
	<FieldGroup>
		<Listbox
			label="Toppings (required)"
			name="topping"
			options={toppings}
			multiple
			required
			description="Up to three, at no extra cost."
			{error}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Order</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Ordered: {submitted.join(', ') || 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>
