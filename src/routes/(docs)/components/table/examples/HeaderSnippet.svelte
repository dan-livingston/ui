<script lang="ts">
	import {
		Button,
		Table,
		Tooltip,
		type TableColumn,
		type TooltipTrigger
	} from '@dan-livingston/ui';

	interface Server {
		name: string;
		region: string;
		uptime: number;
	}

	const servers: Server[] = [
		{ name: 'api-1', region: 'Frankfurt', uptime: 99.98 },
		{ name: 'api-2', region: 'Oregon', uptime: 99.5 },
		{ name: 'db-1', region: 'Frankfurt', uptime: 100 }
	];

	const columns: TableColumn<Server>[] = [
		{ key: 'name', label: 'Server', sortable: true },
		{ key: 'region', label: 'Region', sortable: true },
		{ key: 'uptime', label: 'Uptime', align: 'end' }
	];
</script>

<Table caption="Servers" rows={servers} {columns} rowHeader="name">
	{#snippet header(column: TableColumn<Server>)}
		{#if column.key === 'uptime'}
			<span class="with-help">
				{column.label}
				<Tooltip text="Over the last 30 days">
					{#snippet children(trigger: TooltipTrigger)}
						<Button {...trigger()} aria-label="About uptime">
							<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
								<circle cx="8" cy="8" r="6.5" />
								<path d="M8 7.5v4M8 5v.5" />
							</svg>
						</Button>
					{/snippet}
				</Tooltip>
			</span>
		{:else}
			{column.label}
		{/if}
	{/snippet}
	{#snippet cell(server: Server, column: TableColumn<Server>)}
		{column.key === 'uptime' ? `${server.uptime}%` : server[column.key]}
	{/snippet}
</Table>

<style>
	.with-help {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
	}

	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
	}
</style>
