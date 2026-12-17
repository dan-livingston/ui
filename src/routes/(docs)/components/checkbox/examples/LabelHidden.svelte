<script lang="ts">
	import { Checkbox } from '@dan-livingston/ui';

	const messages = [
		{ id: 1, from: 'Ana', subject: 'Quarterly report' },
		{ id: 2, from: 'Ben', subject: 'Lunch on Friday?' },
		{ id: 3, from: 'Chloé', subject: 'Design review notes' }
	];
</script>

<ul class="messages">
	{#each messages as message (message.id)}
		<li>
			<Checkbox label={`Select the message from ${message.from}`} labelHidden />
			<span class="from">{message.from}</span>
			<span>{message.subject}</span>
		</li>
	{/each}
</ul>

<style>
	.messages {
		display: grid;
		gap: var(--ui-space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.from {
		min-inline-size: 4rem;
		font-weight: var(--ui-font-weight-heading);
	}
</style>
