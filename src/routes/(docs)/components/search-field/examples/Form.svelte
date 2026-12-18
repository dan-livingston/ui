<script lang="ts">
	import { Button, FieldGroup, SearchField } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	role="search"
	onsubmit={(event) => {
		event.preventDefault();
		const query = (new FormData(event.currentTarget).get('q') as string).trim();
		error = query.length >= 2 ? undefined : 'Enter at least two letters.';
		submitted = error ? '' : query;
	}}
>
	<FieldGroup>
		<SearchField
			label="Search the shop"
			name="q"
			clearLabel="Clear search"
			required
			description="Searches names, origins and tasting notes."
			{error}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Search</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Results for: {submitted || 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>
