<script lang="ts">
	import { Table, type TableColumn } from '@dan-livingston/ui';

	interface Planet {
		name: string;
		moons: number;
		radius: number;
	}

	const planets: Planet[] = [
		{ name: 'Mercury', moons: 0, radius: 2440 },
		{ name: 'Venus', moons: 0, radius: 6052 },
		{ name: 'Earth', moons: 1, radius: 6371 },
		{ name: 'Mars', moons: 2, radius: 3390 }
	];

	const columns: TableColumn<Planet>[] = [
		{ key: 'name', label: 'Planet', sortable: true },
		{ key: 'moons', label: 'Moons', sortable: true, align: 'end' },
		{ key: 'radius', label: 'Radius (km)', sortable: true, align: 'end' }
	];
</script>

<Table caption="Inner planets" rows={planets} {columns} rowHeader="name" />
