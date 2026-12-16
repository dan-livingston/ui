<script lang="ts">
	import { Grid, type TableColumn } from '@dan-livingston/ui';

	interface Order {
		id: string;
		total: number;
	}

	const orders: Order[] = [];

	const columns: TableColumn<Order>[] = [
		{ key: 'id', label: 'Order' },
		{ key: 'total', label: 'Total', align: 'end' }
	];
</script>

<Grid caption="Orders" rows={orders} {columns}>
	{#snippet empty()}
		No orders yet.
	{/snippet}
</Grid>
