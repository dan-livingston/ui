<script lang="ts">
	import { Table, type TableColumn } from '@dan-livingston/ui';

	interface Planet {
		name: string;
		type: string;
		moons: number;
		radius: number;
		distance: number;
		day: number;
	}

	const planets: Planet[] = [
		{ name: 'Mercury', type: 'Terrestrial', moons: 0, radius: 2440, distance: 57.9, day: 4222.6 },
		{ name: 'Venus', type: 'Terrestrial', moons: 0, radius: 6052, distance: 108.2, day: 2802 },
		{ name: 'Earth', type: 'Terrestrial', moons: 1, radius: 6371, distance: 149.6, day: 24 },
		{ name: 'Mars', type: 'Terrestrial', moons: 2, radius: 3390, distance: 228, day: 24.7 }
	];

	const columns: TableColumn<Planet>[] = [
		{ key: 'name', label: 'Planet' },
		{ key: 'type', label: 'Type' },
		{ key: 'moons', label: 'Moons', align: 'end' },
		{ key: 'radius', label: 'Radius (km)', align: 'end' },
		{ key: 'distance', label: 'Distance from the Sun (million km)', align: 'end' },
		{ key: 'day', label: 'Length of day (hours)', align: 'end' }
	];
</script>

<Table
	caption="Inner planets"
	rows={planets}
	{columns}
	rowHeader="name"
	style="inline-size: 20rem"
/>
