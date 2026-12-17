<script lang="ts">
	import { Table, type TableColumn } from '@dan-livingston/ui';

	interface Planet {
		name: string;
		moons: number;
	}

	const planets: Planet[] = [
		{ name: 'Mercury', moons: 0 },
		{ name: 'Earth', moons: 1 },
		{ name: 'Mars', moons: 2 }
	];

	const columns: TableColumn<Planet>[] = [
		{ key: 'name', label: 'Planet', sortable: true },
		{ key: 'moons', label: 'Moons', sortable: true, align: 'end' }
	];
</script>

<div class="brand">
	<Table
		caption="Inner planets"
		rows={planets}
		{columns}
		rowHeader="name"
		sort={{ column: 'name', direction: 'ascending' }}
	/>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(55% 0.06 165), oklch(60% 0.06 165));
	}
</style>
