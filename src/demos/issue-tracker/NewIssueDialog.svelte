<!-- A form for a new issue, in a modal dialog. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Button, Combobox, Dialog, Select, TextArea, TextField } from '@dan-livingston/ui';
	import {
		draftErrors,
		isPriority,
		isStatus,
		priorities,
		statuses,
		type Issue,
		type IssueDraft
	} from './issues.ts';
	import { getIssueStore } from './store.svelte.ts';

	interface Props {
		open: boolean;
		/** The project the form starts on: the one the list shows, if any. */
		project?: string;
		oncreate: (issue: Issue) => void;
	}

	let { open = $bindable(), project, oncreate }: Props = $props();

	const store = getIssueStore();

	const blank = (): IssueDraft => ({
		project: project ?? store.projects[0].id,
		title: '',
		description: '',
		status: 'todo',
		priority: 'none',
		assignee: undefined
	});

	let draft = $state(blank());
	/** Errors show once the form is first submitted, rather than while it's being filled in. */
	let submitted = $state(false);
	let errors = $derived(submitted ? draftErrors(draft) : {});
	let titleField: HTMLInputElement | null = $state(null);

	// Each opening starts a fresh form, on the project the list shows then.
	$effect(() => {
		if (!open) return;
		untrack(() => {
			draft = blank();
			submitted = false;
		});
	});

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		submitted = true;
		if (Object.keys(draftErrors(draft)).length > 0) {
			titleField?.focus();
			return;
		}
		const issue = store.create(draft);
		open = false;
		oncreate(issue);
	}
</script>

<Dialog bind:open closeLabel="Close" class="new-issue">
	{#snippet heading()}New issue{/snippet}
	<form class="form" novalidate {onsubmit}>
		<TextField
			label="Title"
			required
			bind:value={draft.title}
			error={errors.title}
			bind:ref={titleField}
		/>
		<TextArea label="Description" bind:value={draft.description} />
		<div class="row">
			<Select
				label="Project"
				options={store.projects.map((p) => ({ value: p.id, label: p.name }))}
				value={draft.project}
				onchange={(value: string | undefined) => {
					if (value) draft.project = value;
				}}
			/>
			<Select
				label="Status"
				options={[...statuses]}
				value={draft.status}
				onchange={(value: string | undefined) => {
					if (isStatus(value)) draft.status = value;
				}}
			/>
			<Select
				label="Priority"
				options={[...priorities]}
				value={draft.priority}
				onchange={(value: string | undefined) => {
					if (isPriority(value)) draft.priority = value;
				}}
			/>
			<Combobox
				label="Assignee"
				placeholder="Unassigned"
				options={store.personOptions}
				value={draft.assignee ? [draft.assignee] : []}
				onchange={([assignee]: string[]) => (draft.assignee = assignee)}
			/>
		</div>
		<div class="actions">
			<Button onclick={() => (open = false)}>Cancel</Button>
			<Button type="submit">Create issue</Button>
		</div>
	</form>
</Dialog>

<style>
	/* Room for two columns of fields, which won't shrink to fit a narrower one (#70). */
	:global(.new-issue) {
		inline-size: 40rem;
	}

	.form {
		display: grid;
		gap: var(--ui-space-4);
	}

	.row {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--ui-field-min-inline-size), 1fr));
		gap: var(--ui-space-4);
	}

	.actions {
		display: flex;
		justify-content: end;
		gap: var(--ui-space-2);
	}
</style>
