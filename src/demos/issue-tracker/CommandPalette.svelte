<!-- Every action and issue, found by typing, in a modal dialog that Control+K or ⌘K opens. -->
<script lang="ts">
	import { Command, Dialog, type CommandEntry, type CommandItem } from '@dan-livingston/ui';
	import { getIssueStore } from './store.svelte.ts';

	interface Props {
		open: boolean;
		rightToLeft: boolean;
		/**
		 * Called with the picked command's value: `new`, `mine`, `rtl`, `theme:<choice>`,
		 * `project:<id>` (empty for every project) or `issue:<id>`.
		 */
		onselect: (value: string) => void;
	}

	let { open = $bindable(), rightToLeft, onselect }: Props = $props();

	const store = getIssueStore();

	let query = $state('');

	let commands: CommandEntry[] = $derived([
		{
			type: 'group',
			label: 'Actions',
			items: [
				{ value: 'new', label: 'New issue', keywords: ['create', 'add'] },
				{ value: 'theme:light', label: 'Use the light theme' },
				{ value: 'theme:dark', label: 'Use the dark theme' },
				{ value: 'theme:system', label: "Use the system's theme" },
				{
					value: 'rtl',
					label: rightToLeft ? 'Lay out left to right' : 'Lay out right to left',
					keywords: ['direction', 'rtl', 'ltr']
				}
			]
		},
		{
			type: 'group',
			label: 'Go to',
			items: [
				{ value: 'project:', label: 'All issues' },
				{ value: 'mine', label: 'Issues assigned to me' },
				...store.projects.map((project) => ({
					value: `project:${project.id}`,
					label: project.name
				}))
			]
		},
		{
			type: 'group',
			label: 'Issues',
			items: store.issues.map((issue) => ({
				value: `issue:${issue.id}`,
				label: `${issue.id} ${issue.title}`
			}))
		}
	]);

	// Each opening starts from an empty query.
	$effect(() => {
		if (open) query = '';
	});
</script>

<Dialog bind:open closeLabel="Close" class="command-palette">
	{#snippet heading()}Commands{/snippet}
	<Command
		class="palette"
		label="Search commands and issues"
		placeholder="Type a command or an issue…"
		items={commands}
		bind:query
		onselect={(item: CommandItem) => onselect(item.value)}
	>
		{#snippet empty(text)}
			Nothing matches “{text}”.
		{/snippet}
	</Command>
</Dialog>

<style>
	:global(.command-palette) {
		inline-size: min(36rem, 90vw);
	}

	/* A field is only as wide as its content until it's given a width (#70). */
	:global(.command-palette .palette) {
		display: grid;
	}
</style>
