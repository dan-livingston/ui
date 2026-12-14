<script lang="ts">
	import { Table, type TableColumn } from '@dan-livingston/ui';

	interface Task {
		title: string;
		owner: string;
		done: boolean;
	}

	const tasks: Task[] = [
		{ title: 'Write the brief', owner: 'Ada', done: true },
		{ title: 'Review the draft', owner: 'Grace', done: false },
		{ title: 'Ship it', owner: 'Linus', done: false }
	];

	const columns: TableColumn<Task>[] = [
		{ key: 'title', label: 'Task' },
		{ key: 'owner', label: 'Owner' },
		{ key: 'done', label: 'Status' }
	];
</script>

<Table caption="Tasks" rows={tasks} {columns} rowHeader="title">
	{#snippet cell(task: Task, column: TableColumn<Task>)}
		{#if column.key === 'done'}
			<span class={['status', { done: task.done }]}>{task.done ? 'Done' : 'To do'}</span>
		{:else}
			{task[column.key]}
		{/if}
	{/snippet}
</Table>

<style>
	.status {
		padding-inline: var(--ui-space-2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-sm);
	}

	.done {
		border-color: var(--ui-color-accent);
	}
</style>
