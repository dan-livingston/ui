<script lang="ts">
	import { Button, Grid, type TableColumn } from '@dan-livingston/ui';

	interface Message {
		id: string;
		subject: string;
		from: string;
		actions: string;
	}

	let messages: Message[] = $state([
		{ id: 'm1', subject: 'Quarterly report', from: 'Ada', actions: '' },
		{ id: 'm2', subject: 'Lunch on Friday?', from: 'Grace', actions: '' },
		{ id: 'm3', subject: 'Release notes draft', from: 'Linus', actions: '' }
	]);

	let starred: string[] = $state([]);

	const columns: TableColumn<Message>[] = [
		{ key: 'subject', label: 'Subject' },
		{ key: 'from', label: 'From' },
		{ key: 'actions', label: 'Actions' }
	];

	const toggleStar = (id: string) => {
		starred = starred.includes(id) ? starred.filter((other) => other !== id) : [...starred, id];
	};
</script>

<Grid caption="Inbox" rows={messages} {columns} rowHeader="subject">
	{#snippet cell(message: Message, column: TableColumn<Message>)}
		{#if column.key === 'subject'}
			<a href="https://example.com/messages/{message.id}">{message.subject}</a>
		{:else if column.key === 'actions'}
			<Button pressed={starred.includes(message.id)} onpressedchange={() => toggleStar(message.id)}>
				Star
			</Button>
			<Button onclick={() => (messages = messages.filter((other) => other !== message))}>
				Delete
			</Button>
		{:else}
			{message[column.key]}
		{/if}
	{/snippet}
</Grid>
