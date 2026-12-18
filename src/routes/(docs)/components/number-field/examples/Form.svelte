<script lang="ts">
	import { Button, FieldGroup, NumberField } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const adults = Number(data.get('adults'));
		const children = Number(data.get('children'));
		error = children > adults * 3 ? 'Bring one adult for every three children' : undefined;
		submitted = error ? '' : `${adults} adults, ${children} children`;
	}}
>
	<FieldGroup>
		<NumberField
			label="Adults"
			name="adults"
			required
			min={1}
			max={9}
			decrementLabel="Fewer adults"
			incrementLabel="More adults"
		/>
		<NumberField
			label="Children"
			name="children"
			value={0}
			min={0}
			max={9}
			description="Under 12 on the day of travel."
			{error}
			decrementLabel="Fewer children"
			incrementLabel="More children"
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Book</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Booked: {submitted || 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>
