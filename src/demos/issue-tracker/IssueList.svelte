<!-- The issues in the current view: its filters, a page of the table, and actions on the selection. -->
<script lang="ts">
	import {
		Avatar,
		Badge,
		Breadcrumb,
		Button,
		Combobox,
		Pagination,
		Select,
		Table,
		Toolbar,
		type TableColumn,
		type TableSort
	} from '@dan-livingston/ui';
	import {
		compareIssues,
		filterIssues,
		pageCount,
		pageOf,
		priorities,
		priorityLabel,
		priorityVariant,
		sortIssues,
		statuses,
		statusLabel,
		statusVariant,
		timeAgo,
		type Issue,
		type Priority,
		type SortColumn,
		type Status,
		type View
	} from './issues.ts';
	import { getIssueStore } from './store.svelte.ts';

	interface Props {
		view: View;
		/** The URL of the view with `change` applied. */
		hrefFor: (change: Partial<View>) => string;
		navigate: (change: Partial<View>, replace?: boolean) => void;
		/** The ids of the selected issues. */
		selection: string[];
		ondelete: (ids: string[]) => void;
		ondone: (ids: string[]) => void;
	}

	let { view, hrefFor, navigate, selection = $bindable(), ondelete, ondone }: Props = $props();

	const store = getIssueStore();

	const any = 'any';

	let title = $derived(store.projectName(view.project) ?? 'All issues');
	let matching = $derived(sortIssues(filterIssues(store.issues, view), view.sort, store.people));
	let pages = $derived(pageCount(matching.length));
	let shown = $derived(pageOf(matching, view.page));
	let filtered = $derived(Boolean(view.status || view.priority || view.assignee || view.query));

	// The table sorts the page it's given with the same comparisons, so its order matches the list's.
	const column = (key: SortColumn, label: string): TableColumn<Issue> => ({
		key,
		label,
		sortable: true,
		compare: compareIssues(key, store.people)
	});
	const columns = [
		column('id', 'Issue'),
		column('title', 'Title'),
		column('status', 'Status'),
		column('priority', 'Priority'),
		column('assignee', 'Assignee'),
		column('updated', 'Updated')
	];

	const filterOptions = <T extends string>(
		label: string,
		options: readonly { value: T; label: string }[]
	) => [{ value: any, label }, ...options];
</script>

<div class="issue-list">
	<Breadcrumb
		label="Breadcrumb"
		items={[
			{ label: 'Pinecone', href: hrefFor({ project: undefined, issue: undefined, page: 1 }) },
			{ label: title, href: hrefFor({ issue: undefined }) }
		]}
	/>
	<h1 id="list-heading" tabindex="-1">{title}</h1>

	<Toolbar class="filters" label="Filters">
		<Select
			label="Status"
			options={filterOptions('Any status', statuses)}
			value={view.status ?? any}
			onchange={(value: string | undefined) =>
				navigate({ status: value === any ? undefined : (value as Status), page: 1 })}
		/>
		<Select
			label="Priority"
			options={filterOptions('Any priority', priorities)}
			value={view.priority ?? any}
			onchange={(value: string | undefined) =>
				navigate({ priority: value === any ? undefined : (value as Priority), page: 1 })}
		/>
		<Combobox
			label="Assignee"
			placeholder="Anyone"
			options={[{ value: 'none', label: 'Unassigned' }, ...store.personOptions]}
			value={view.assignee ? [view.assignee] : []}
			onchange={([assignee]: string[]) => navigate({ assignee, page: 1 })}
		/>
		<Button
			disabled={!filtered}
			onclick={() =>
				navigate({
					status: undefined,
					priority: undefined,
					assignee: undefined,
					query: '',
					page: 1
				})}
		>
			Clear filters
		</Button>
	</Toolbar>

	<Toolbar class="bulk" label="Selected issues">
		<span class="selected-count" role="status">
			{selection.length === 0 ? '' : `${selection.length} selected`}
		</span>
		<Button disabled={selection.length === 0} onclick={() => ondone(selection)}>
			Mark as done
		</Button>
		<Button variant="danger" disabled={selection.length === 0} onclick={() => ondelete(selection)}>
			Delete
		</Button>
	</Toolbar>

	<Table
		{columns}
		rows={shown}
		rowHeader="title"
		aria-labelledby="list-heading"
		sort={view.sort}
		onsortchange={(sort: TableSort) => navigate({ sort: sort as View['sort'], page: 1 })}
		selectionKey="id"
		bind:selection
		selectRowLabel={(issue: Issue) => `Select ${issue.id}`}
		selectAllLabel="Select this page"
	>
		{#snippet cell(issue: Issue, { key }: TableColumn<Issue>)}
			{#if key === 'id'}
				{issue.id}
			{:else if key === 'title'}
				<a
					href={hrefFor({ issue: issue.id })}
					data-issue={issue.id}
					aria-current={view.issue === issue.id ? 'true' : undefined}
				>
					{issue.title}
				</a>
			{:else if key === 'status'}
				<Badge variant={statusVariant(issue.status)}>{statusLabel(issue.status)}</Badge>
			{:else if key === 'priority'}
				<Badge variant={priorityVariant(issue.priority)}>{priorityLabel(issue.priority)}</Badge>
			{:else if key === 'assignee'}
				{@const name = store.personName(issue.assignee)}
				{#if name}
					<span class="person"><Avatar {name} decorative />{name}</span>
				{:else}
					<span class="muted">Unassigned</span>
				{/if}
			{:else if key === 'updated'}
				<time datetime={issue.updated}>{timeAgo(issue.updated, store.now)}</time>
			{/if}
		{/snippet}
		{#snippet empty()}
			{filtered ? 'No issues match these filters.' : 'No issues yet.'}
		{/snippet}
	</Table>

	{#if pages > 1}
		<Pagination
			label="Pages"
			previousLabel="Previous page"
			nextLabel="Next page"
			pageLabel={(page: string) => `Page ${page}`}
			count={pages}
			page={Math.min(view.page, pages)}
			href={(page: number) => hrefFor({ page })}
		/>
	{/if}
</div>

<style>
	.issue-list {
		display: grid;
		gap: var(--ui-space-4);
		align-content: start;
		padding: var(--ui-space-4);
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
	}

	.issue-list :global(:is(.filters, .bulk)) {
		flex-wrap: wrap;
	}

	/* The filters' controls sit under their labels, so they line up along their bottom edges. */
	.issue-list :global(.filters) {
		align-items: end;
	}

	.issue-list :global(.bulk) {
		align-items: center;
	}

	.selected-count {
		color: var(--ui-color-fg-muted);
		font-size: 0.875rem;
	}

	a {
		color: var(--ui-color-accent);

		&[aria-current='true'] {
			font-weight: var(--ui-font-weight-heading);
		}
	}

	.person {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
		white-space: nowrap;
	}

	.muted {
		color: var(--ui-color-fg-muted);
	}

	time {
		white-space: nowrap;
	}
</style>
