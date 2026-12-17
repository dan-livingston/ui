<script lang="ts">
	import { Table, type TableColumn } from '@dan-livingston/ui';

	interface File {
		id: number;
		name: string;
		size: number;
	}

	const files: File[] = [
		{ id: 1, name: 'report.pdf', size: 240 },
		{ id: 2, name: 'photo.jpg', size: 1830 },
		{ id: 3, name: 'notes.txt', size: 4 }
	];

	const columns: TableColumn<File>[] = [
		{ key: 'name', label: 'Name', sortable: true },
		{ key: 'size', label: 'Size (KB)', sortable: true, align: 'end' }
	];

	let selection: number[] = $state([2]);
</script>

<Table
	caption="Files"
	rows={files}
	{columns}
	rowHeader="name"
	selectionKey="id"
	bind:selection
	selectRowLabel={(file: File) => `Select ${file.name}`}
	selectAllLabel="Select all files"
/>
<p>{selection.length} selected</p>
