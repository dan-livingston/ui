<script lang="ts">
	import { Button, SearchField } from '@dan-livingston/ui';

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
	<SearchField
		label="Search the shop"
		name="q"
		clearLabel="Clear search"
		required
		description="Searches names, origins and tasting notes."
		{error}
	/>
	<Button type="submit">Search</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Results for: {submitted || 'nothing yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
