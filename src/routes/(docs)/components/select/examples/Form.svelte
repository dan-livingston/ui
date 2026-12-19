<script lang="ts">
	import { Button, FieldGroup, Select } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'grape', label: 'Grape' },
		{ value: 'mango', label: 'Mango' }
	];

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const fruit = new FormData(event.currentTarget).get('fruit') as string;
		error = fruit === 'banana' ? 'Bananas are out of stock' : undefined;
		submitted = error ? '' : fruit;
	}}
>
	<FieldGroup>
		<Select
			label="Fruit (required)"
			name="fruit"
			options={fruits}
			placeholder="Choose a fruit"
			required
			description="We deliver on Mondays."
			{error}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Order</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Ordered: {submitted || 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>
