<script lang="ts">
	import { Table, type TableColumn } from '@dan-livingston/ui';

	interface Planet {
		name: string;
		moons: number;
	}

	const planets: Planet[] = [
		{ name: 'عطارد', moons: 0 },
		{ name: 'الأرض', moons: 1 },
		{ name: 'المريخ', moons: 2 }
	];

	const columns: TableColumn<Planet>[] = [
		{ key: 'name', label: 'الكوكب', sortable: true },
		{ key: 'moons', label: 'الأقمار', sortable: true, align: 'end' }
	];

	let selection: string[] = $state(['الأرض']);
</script>

<div dir="rtl" lang="ar">
	<Table
		caption="الكواكب الداخلية"
		rows={planets}
		{columns}
		rowHeader="name"
		selectionKey="name"
		bind:selection
		selectRowLabel={(planet: Planet) => `تحديد ${planet.name}`}
		selectAllLabel="تحديد كل الكواكب"
	/>
</div>
