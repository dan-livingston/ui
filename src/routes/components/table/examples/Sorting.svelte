<script lang="ts">
	import { Table, type TableColumn, type TableSort } from '@dan-livingston/ui';

	interface Release {
		version: string;
		date: Date;
		notes: string;
	}

	const releases: Release[] = [
		{ version: '1.10.0', date: new Date(2026, 8, 2), notes: 'Adds dark mode' },
		{ version: '1.9.2', date: new Date(2026, 6, 14), notes: 'Fixes a crash on start' },
		{ version: '1.2.0', date: new Date(2025, 11, 1), notes: 'Adds export' }
	];

	const columns: TableColumn<Release>[] = [
		{ key: 'version', label: 'Version', sortable: true },
		{ key: 'date', label: 'Released', sortable: true },
		{ key: 'notes', label: 'Notes' }
	];

	let sort: TableSort = $state({ column: 'date', direction: 'descending' });
</script>

<Table caption="Releases" rows={releases} {columns} rowHeader="version" bind:sort>
	{#snippet cell(release: Release, column: TableColumn<Release>)}
		{#if column.key === 'date'}
			{release.date.toLocaleDateString('en', { dateStyle: 'medium' })}
		{:else}
			{release[column.key]}
		{/if}
	{/snippet}
</Table>
